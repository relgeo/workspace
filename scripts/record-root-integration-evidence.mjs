#!/usr/bin/env node

import { createHash } from "node:crypto";
import { appendFile, mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

const [runPath, artifactsPath, ledgerDirArg] = process.argv.slice(2);
if (!runPath || !artifactsPath || !ledgerDirArg) {
  console.error("Usage: record-root-integration-evidence.mjs <workflow-run.json> <artifacts.json> <ledger-directory>");
  process.exit(2);
}

const run = JSON.parse(await readFile(runPath, "utf8"));
const artifactPayload = JSON.parse(await readFile(artifactsPath, "utf8"));
const ledgerDir = resolve(ledgerDirArg);
const workflowPath = ".github/workflows/integration.yml";

if (!Array.isArray(artifactPayload.artifacts) || artifactPayload.artifacts.length === 0 ||
    artifactPayload.total_count !== artifactPayload.artifacts.length) {
  throw new Error("Workflow artifact metadata is incomplete; refusing to create a partial evidence record.");
}

if (run.repository?.full_name !== "relgeo/workspace" || run.name !== "Integration" ||
    run.path !== workflowPath || run.event !== "push" || run.head_branch !== "main" ||
    run.status !== "completed" || run.conclusion !== "success") {
  throw new Error("Only successful relgeo/workspace Integration push runs on main can be recorded.");
}
if (!/^\d+$/.test(String(run.id)) || !/^[a-f0-9]{40}$/.test(run.head_sha ?? "") ||
    !/^https:\/\//.test(run.html_url ?? "") || !Number.isFinite(Date.parse(run.updated_at ?? ""))) {
  throw new Error("Workflow run metadata is incomplete or malformed.");
}

const scope = `root-integration:${run.head_sha}`;
const proofIdentity = {
  repository: "relgeo/workspace",
  workflowPath,
  runId: String(run.id),
  headSha: run.head_sha,
  scope,
};
const identityTuple = [proofIdentity.repository, proofIdentity.workflowPath, proofIdentity.runId,
  proofIdentity.headSha, proofIdentity.scope].join("|");
const proofId = `sha256:${createHash("sha256").update(identityTuple).digest("hex")}`;
const artifacts = artifactPayload.artifacts.map((artifact) => {
  if (!/^\d+$/.test(String(artifact.id)) || typeof artifact.name !== "string" ||
      !/^sha256:[a-f0-9]{64}$/.test(artifact.digest ?? "") ||
      !Number.isFinite(Date.parse(artifact.expires_at ?? ""))) {
    throw new Error(`Artifact ${artifact.name ?? artifact.id ?? "(unknown)"} lacks valid provider digest/expiry metadata.`);
  }
  return {
    repository: "relgeo/workspace",
    runId: String(run.id),
    artifactId: String(artifact.id),
    name: artifact.name,
    digest: artifact.digest,
    expiresAt: new Date(artifact.expires_at).toISOString(),
  };
});

const record = {
  schemaVersion: 1,
  recordType: "relgeo-workflow-evidence/v1",
  proofIdentity,
  proofId,
  correlationId: `relgeo-root-integration-${run.id}`,
  recordedAt: new Date(run.updated_at).toISOString(),
  source: {
    repository: "relgeo/workspace",
    workflowPath,
    runId: String(run.id),
    runUrl: run.html_url,
    event: run.event,
    branch: run.head_branch,
    headSha: run.head_sha,
    conclusion: run.conclusion,
  },
  acceptedRootRevision: run.head_sha,
  relatedRevisions: [],
  scope: "Successful canonical Root Integration on the accepted main revision.",
  evidenceClass: "canonical-ci",
  artifacts,
  supersedes: null,
  claimLimit: "Proves this Root Integration run succeeded at its main revision and records provider artifact metadata. It does not prove a later Pages deployment, public smoke, release publication, or that artifact bytes remain available after expiry.",
};

await mkdir(ledgerDir, { recursive: true });
const destination = resolve(ledgerDir, `integration-${run.id}.json`);
let created = false;
try {
  const existing = JSON.parse(await readFile(destination, "utf8"));
  if (existing.proofId !== proofId || existing.proofIdentity?.headSha !== run.head_sha) {
    throw new Error(`Existing ledger record ${destination} conflicts with this workflow run.`);
  }
} catch (error) {
  if (error.code !== "ENOENT") throw error;
  await writeFile(destination, `${JSON.stringify(record, null, 2)}\n`, { flag: "wx" });
  created = true;
}

const outputPath = process.env.GITHUB_OUTPUT;
if (outputPath) await appendFile(outputPath, `created=${created}\nrecord=${destination}\n`);
console.log(created ? `Created ${destination}` : `Existing proof ${proofId} is already recorded; left it unchanged.`);
