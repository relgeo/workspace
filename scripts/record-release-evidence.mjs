#!/usr/bin/env node

import { createHash } from "node:crypto";
import { appendFile, mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

const [runPath, artifactsPath, jobsPath, commitPath, planPath, recordPath, ledgerDirArg] = process.argv.slice(2);
if (![runPath, artifactsPath, jobsPath, commitPath, planPath, recordPath, ledgerDirArg].every(Boolean)) {
  console.error("Usage: record-release-evidence.mjs <workflow-run.json> <artifacts.json> <jobs.json> <commit.json> <validation-plan.json> <release-record.json> <ledger-directory>");
  process.exit(2);
}

const [run, artifactPayload, jobsPayload, commit, plan, release] = await Promise.all([
  runPath, artifactsPath, jobsPath, commitPath, planPath, recordPath,
].map(async (path) => JSON.parse(await readFile(path, "utf8"))));
const ledgerDir = resolve(ledgerDirArg);
const workflowPath = ".github/workflows/validate-release-record.yml";

if (run.repository?.full_name !== "relgeo/workspace" || run.name !== "Validate Release Record" ||
    run.path !== workflowPath || !["push", "workflow_dispatch"].includes(run.event) ||
    run.head_branch !== "main" || run.status !== "completed" || run.conclusion !== "success") {
  throw new Error("Only successful relgeo/workspace release validation runs on main can be recorded.");
}
if (!/^\d+$/.test(String(run.id)) || !/^[a-f0-9]{40}$/.test(run.head_sha ?? "") ||
    !Number.isInteger(run.run_attempt) || run.run_attempt < 1 ||
    !/^https:\/\//.test(run.html_url ?? "") || !Number.isFinite(Date.parse(run.updated_at ?? ""))) {
  throw new Error("Workflow run metadata is incomplete or malformed.");
}
if (commit.sha !== run.head_sha || plan.rootRevision !== run.head_sha ||
    plan.state !== "ready" && plan.state !== "no_lockfile_changes" ||
    plan.releaseVersion !== release.releaseVersion || plan.releaseRecord !== `docs/releases/${release.releaseVersion}.json` ||
    release.status !== "completed" || release.publicationMode !== "manual-2fa") {
  throw new Error("Release record, registry validation plan, and accepted run revision do not match.");
}
if (!Array.isArray(artifactPayload.artifacts) || artifactPayload.total_count !== artifactPayload.artifacts.length ||
    !Array.isArray(jobsPayload.jobs) || jobsPayload.total_count !== jobsPayload.jobs.length || jobsPayload.jobs.length === 0) {
  throw new Error("Workflow artifact or job metadata is incomplete.");
}
const gates = jobsPayload.jobs.map((job) => {
  if (typeof job.name !== "string" || !["success", "skipped"].includes(job.conclusion)) {
    throw new Error(`Release validation job ${job.name ?? "(unknown)"} has an unsupported conclusion.`);
  }
  return { name: job.name, conclusion: job.conclusion };
});
const artifacts = artifactPayload.artifacts.map((artifact) => {
  if (!/^\d+$/.test(String(artifact.id)) || typeof artifact.name !== "string" ||
      !/^sha256:[a-f0-9]{64}$/.test(artifact.digest ?? "") || !Number.isFinite(Date.parse(artifact.expires_at ?? ""))) {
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
if (!artifacts.some((artifact) => artifact.name === `relgeo-release-validation-${run.id}`)) {
  throw new Error("The exact-run release validation candidate artifact is missing from provider metadata.");
}

const scope = `release-validation:${release.releaseVersion}:${run.head_sha}`;
const proofIdentity = {
  repository: "relgeo/workspace",
  workflowPath,
  runId: String(run.id),
  headSha: run.head_sha,
  scope,
};
const tuple = [proofIdentity.repository, workflowPath, run.id, run.head_sha, scope].join("|");
const proofId = `sha256:${createHash("sha256").update(tuple).digest("hex")}`;
const record = {
  schemaVersion: 3,
  recordType: "relgeo-workflow-evidence/v3",
  proofIdentity,
  proofId,
  correlationId: `relgeo-release-${release.releaseVersion}`,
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
    runAttempt: Number(run.run_attempt),
  },
  acceptedRootRevision: run.head_sha,
  relatedRevisions: [],
  scope: `Completed release ${release.releaseVersion}; the accepted release record passed its contract checks and every changed package version was confirmed on the npm registry.`,
  evidenceClass: "canonical-ci",
  artifacts,
  gates,
  supersedes: null,
  claimLimit: `Proves that release record docs/releases/${release.releaseVersion}.json at the accepted root revision passed release-record validation and that each changed package version was available on npm. It does not claim that this workflow published packages, verify npm gitHead/source identity beyond the release record's recorded evidence, or replace consumer CI, deployment, public smoke, or release approval evidence. Publication remains manual with 2FA.`,
};

await mkdir(ledgerDir, { recursive: true });
const destination = resolve(ledgerDir, `release-${run.id}.json`);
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
