#!/usr/bin/env node

import { createHash } from "node:crypto";
import { appendFile, mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import childCiPolicy from "./child-ci-sync-policy.cjs";

const { SPECS, validateWorkflowRun } = childCiPolicy;

const [runPath, jobsPath, artifactsPath, metadataPath, ledgerDirArg] = process.argv.slice(2);
if (!runPath || !jobsPath || !artifactsPath || !metadataPath || !ledgerDirArg) {
  console.error("Usage: record-child-ci-evidence.mjs <workflow-run.json> <jobs.json> <artifacts.json> <dispatch.json> <ledger-directory>");
  process.exit(2);
}

const run = JSON.parse(await readFile(runPath, "utf8"));
const jobsPayload = JSON.parse(await readFile(jobsPath, "utf8"));
const artifactPayload = JSON.parse(await readFile(artifactsPath, "utf8"));
const metadata = JSON.parse(await readFile(metadataPath, "utf8"));
const ledgerDir = resolve(ledgerDirArg);
const expected = SPECS[metadata.submodule];

if (!expected || metadata.repository !== `relgeo/${expected.repository}` ||
    metadata.path !== expected.path || metadata.workflow !== expected.workflow ||
    !/^\d+$/.test(String(metadata.runId)) || !/^[a-f0-9]{40}$/.test(metadata.sha ?? "")) {
  throw new Error("Child dispatch metadata does not match the canonical workspace allowlist.");
}

const runCheck = validateWorkflowRun({
  run,
  expectedSha: metadata.sha,
  expectedWorkflow: expected.workflow,
  sourceRepository: expected.repository,
});
if (!runCheck.ok || String(run.id) !== String(metadata.runId)) {
  throw new Error(`Child run failed canonical verification: ${[...runCheck.failures, String(run.id) !== String(metadata.runId) ? `run ID ${run.id} does not match ${metadata.runId}` : ""].filter(Boolean).join("; ")}`);
}
if (!Number.isInteger(run.run_attempt) || run.run_attempt < 1 ||
    !/^https:\/\//.test(run.html_url ?? "") || !Number.isFinite(Date.parse(run.updated_at ?? ""))) {
  throw new Error("Child run attempt, URL, or completion timestamp is invalid.");
}
if (!Array.isArray(jobsPayload.jobs) || jobsPayload.total_count !== jobsPayload.jobs.length || jobsPayload.jobs.length === 0) {
  throw new Error("Child run job metadata is incomplete; refusing to create partial evidence.");
}
const gates = jobsPayload.jobs.map((job) => {
  if (String(job.run_attempt) !== String(run.run_attempt) || job.status !== "completed" ||
      !["success", "skipped"].includes(job.conclusion) || typeof job.name !== "string" || !job.name.trim()) {
    throw new Error(`Child job ${job.name ?? "(unknown)"} does not belong to the verified successful attempt or has an unsupported outcome.`);
  }
  return { name: job.name, conclusion: job.conclusion };
}).sort((a, b) => a.name.localeCompare(b.name));
if (new Set(gates.map((gate) => gate.name)).size !== gates.length) {
  throw new Error("Child run contains duplicate job names; refusing ambiguous gate evidence.");
}
if (!Array.isArray(artifactPayload.artifacts) || artifactPayload.total_count !== artifactPayload.artifacts.length) {
  throw new Error("Child artifact metadata is incomplete; refusing to create partial evidence.");
}
const artifacts = artifactPayload.artifacts.map((artifact) => {
  if (!/^\d+$/.test(String(artifact.id)) || typeof artifact.name !== "string" ||
      !/^sha256:[a-f0-9]{64}$/.test(artifact.digest ?? "") ||
      !Number.isFinite(Date.parse(artifact.expires_at ?? ""))) {
    throw new Error(`Child artifact ${artifact.name ?? artifact.id ?? "(unknown)"} lacks valid provider digest/expiry metadata.`);
  }
  return {
    repository: metadata.repository,
    runId: String(run.id),
    artifactId: String(artifact.id),
    name: artifact.name,
    digest: artifact.digest,
    expiresAt: new Date(artifact.expires_at).toISOString(),
  };
});

const rootRevision = process.env.ACCEPTED_ROOT_REVISION;
if (!/^[a-f0-9]{40}$/.test(rootRevision ?? "")) {
  throw new Error("Current accepted root revision is missing or invalid.");
}
const scope = `child-ci:${metadata.path}:attempt:${run.run_attempt}`;
const proofIdentity = {
  repository: metadata.repository,
  workflowPath: expected.workflow,
  runId: String(run.id),
  headSha: run.head_sha,
  scope,
};
const identityTuple = [proofIdentity.repository, proofIdentity.workflowPath, proofIdentity.runId,
  proofIdentity.headSha, proofIdentity.scope].join("|");
const proofId = `sha256:${createHash("sha256").update(identityTuple).digest("hex")}`;
const record = {
  schemaVersion: 3,
  recordType: "relgeo-workflow-evidence/v3",
  proofIdentity,
  proofId,
  correlationId: `relgeo-child-ci-${metadata.path}-${run.id}-${run.run_attempt}`,
  recordedAt: new Date(run.updated_at).toISOString(),
  source: {
    repository: metadata.repository,
    workflowPath: expected.workflow,
    runId: String(run.id),
    runUrl: run.html_url,
    event: run.event,
    branch: run.head_branch,
    headSha: run.head_sha,
    conclusion: run.conclusion,
    runAttempt: run.run_attempt,
  },
  acceptedRootRevision: rootRevision,
  relatedRevisions: [{ repository: metadata.repository, revision: run.head_sha, role: "child-ci-source" }],
  scope: `Successful child CI attempt; see gates[] for exact completed jobs. ${artifacts.length === 0 ? "The provider run has no uploaded workflow artifacts." : `${artifacts.length} provider artifact(s) are indexed by digest and expiry.`}`,
  evidenceClass: "canonical-ci",
  gates,
  artifacts,
  supersedes: null,
  claimLimit: "Proves only the listed successful child CI run attempt and its provider-reported job outcomes. acceptedRootRevision is the workspace main revision observed during ingestion; this record does not assert that the child revision has been synchronized into that root revision or that downstream consumers/deployments passed. Toolchain detail is not yet standardized across child workflows.",
};

await mkdir(ledgerDir, { recursive: true });
const destination = resolve(ledgerDir, `child-${metadata.path}-${run.id}-${run.run_attempt}.json`);
let created = false;
try {
  const existing = JSON.parse(await readFile(destination, "utf8"));
  if (existing.proofId !== proofId || existing.proofIdentity?.headSha !== run.head_sha) {
    throw new Error(`Existing ledger record ${destination} conflicts with this child CI attempt.`);
  }
} catch (error) {
  if (error.code !== "ENOENT") throw error;
  await writeFile(destination, `${JSON.stringify(record, null, 2)}\n`, { flag: "wx" });
  created = true;
}

const outputPath = process.env.GITHUB_OUTPUT;
if (outputPath) await appendFile(outputPath, `created=${created}\nrecord=${destination}\nrun_attempt=${run.run_attempt}\n`);
console.log(created ? `Created ${destination}` : `Existing proof ${proofId} is already recorded; left it unchanged.`);
