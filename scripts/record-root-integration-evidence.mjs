#!/usr/bin/env node

import { createHash } from "node:crypto";
import { appendFile, mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

const [runPath, artifactsPath, jobsPath, commitPath, ledgerDirArg] = process.argv.slice(2);
if (!runPath || !artifactsPath || !jobsPath || !commitPath || !ledgerDirArg) {
  console.error("Usage: record-root-integration-evidence.mjs <workflow-run.json> <artifacts.json> <jobs.json> <commit.json> <ledger-directory>");
  process.exit(2);
}

const run = JSON.parse(await readFile(runPath, "utf8"));
const artifactPayload = JSON.parse(await readFile(artifactsPath, "utf8"));
const jobsPayload = JSON.parse(await readFile(jobsPath, "utf8"));
const commitPayload = JSON.parse(await readFile(commitPath, "utf8"));
const ledgerDir = resolve(ledgerDirArg);
const workflowPath = ".github/workflows/integration.yml";

if (!Array.isArray(artifactPayload.artifacts) ||
    artifactPayload.total_count !== artifactPayload.artifacts.length) {
  throw new Error("Workflow artifact metadata is incomplete; refusing to create a partial evidence record.");
}
if (!Array.isArray(jobsPayload.jobs) || jobsPayload.total_count !== jobsPayload.jobs.length ||
    jobsPayload.jobs.length === 0) {
  throw new Error("Workflow job metadata is incomplete; refusing to create a partial evidence record.");
}

if (run.repository?.full_name !== "relgeo/workspace" || run.name !== "Integration" ||
    run.path !== workflowPath || run.event !== "push" || run.head_branch !== "main" ||
    run.status !== "completed" || run.conclusion !== "success") {
  throw new Error("Only successful relgeo/workspace Integration push runs on main can be recorded.");
}
if (!/^\d+$/.test(String(run.id)) || !/^[a-f0-9]{40}$/.test(run.head_sha ?? "") ||
    !Number.isInteger(run.run_attempt) || run.run_attempt < 1 ||
    !/^https:\/\//.test(run.html_url ?? "") || !Number.isFinite(Date.parse(run.updated_at ?? ""))) {
  throw new Error("Workflow run metadata is incomplete or malformed.");
}
if (commitPayload.sha !== run.head_sha) {
  throw new Error("Commit metadata does not match the workflow run revision.");
}

const changedPaths = Array.isArray(commitPayload.files)
  ? commitPayload.files.map((file) => file.filename).filter((file) => typeof file === "string")
  : [];
const onlyEvidenceRecords = changedPaths.length > 0 && changedPaths.every((file) =>
  /^docs\/evidence\/ledger\/[^/]+\.json$/.test(file) &&
  !/^docs\/evidence\/ledger\/schema-v\d+\.json$/.test(file));
const onlyPlanningDocs = changedPaths.length > 0 && changedPaths.every((file) =>
  /^docs\/(?:plans|decisions)\/[^/]+\.md$/.test(file) ||
  /^docs\/capability-map\/proposals\/[^/]+\.json$/.test(file) ||
  /^docs\/capability-map\/cross-repository\/evidence-(?:bindings\.json|proposal\.md)$/.test(file) ||
  file === "docs/evidence/ledger/README.md");
const pagesPaths = new Set(["playground", "relgeo.github.io", "docs/integration-baseline.json"]);
const onlyPagesSurfaces = changedPaths.length > 0 && changedPaths.every((file) => pagesPaths.has(file)) &&
  changedPaths.some((file) => file === "playground" || file === "relgeo.github.io");
const scopeKind = commitPayload.files?.length >= 300
  ? "full"
  : onlyEvidenceRecords ? "evidence"
    : onlyPlanningDocs ? "planning"
      : onlyPagesSurfaces ? "pages"
        : "full";
const scopeDescriptions = {
  evidence: "Evidence-only Root Integration; static contracts and ledger checks passed, while product and platform gates were skipped.",
  planning: "Planning-only Root Integration; static contracts passed, while product, public, and platform gates were skipped.",
  pages: "Pages-surface-only Root Integration; Playground/doc-site candidate, browser, provenance, and artifact checks passed; unrelated gates were skipped.",
  full: "Full Root Integration; all required gates passed, with intentionally skipped jobs listed in gates.",
};

const gates = jobsPayload.jobs.map((job) => {
  if (typeof job.name !== "string" || !["success", "skipped"].includes(job.conclusion)) {
    throw new Error(`Workflow job ${job.name ?? "(unknown)"} has an unsupported conclusion.`);
  }
  return { name: job.name, conclusion: job.conclusion };
});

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
  schemaVersion: 3,
  recordType: "relgeo-workflow-evidence/v3",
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
    runAttempt: Number(run.run_attempt),
  },
  acceptedRootRevision: run.head_sha,
  relatedRevisions: [],
  scope: scopeDescriptions[scopeKind],
  evidenceClass: "canonical-ci",
  artifacts,
  gates,
  supersedes: null,
  claimLimit: "Proves this Root Integration run and its recorded gate outcomes at the accepted main revision. Artifact metadata lists only provider artifacts actually produced; an empty list means that scope produced none. It does not prove a later deployment, public smoke, release publication, or that artifact bytes remain available after expiry.",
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
