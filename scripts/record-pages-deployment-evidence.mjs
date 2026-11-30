#!/usr/bin/env node

import { createHash } from "node:crypto";
import { appendFile, mkdir, readFile, writeFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { resolve } from "node:path";

const [runPath, artifactsPath, evidencePath, ledgerDirArg] = process.argv.slice(2);
if (!runPath || !artifactsPath || !evidencePath || !ledgerDirArg) {
  console.error("Usage: record-pages-deployment-evidence.mjs <workflow-run.json> <artifacts.json> <pages-deployment.json> <ledger-directory>");
  process.exit(2);
}

const run = JSON.parse(await readFile(runPath, "utf8"));
const artifactPayload = JSON.parse(await readFile(artifactsPath, "utf8"));
const evidence = JSON.parse(await readFile(evidencePath, "utf8"));
const ledgerDir = resolve(ledgerDirArg);
const workflowPath = ".github/workflows/pages.yml";
const runAttempt = Number(process.env.RUN_ATTEMPT);

if (!Array.isArray(artifactPayload.artifacts) || artifactPayload.total_count !== artifactPayload.artifacts.length) {
  throw new Error("Pages artifact metadata is incomplete; refusing to create a partial evidence record.");
}
if (run.repository?.full_name !== "relgeo/relgeo.github.io" || run.name !== "Deploy RelGeo website" ||
    run.path !== workflowPath || run.event !== "workflow_dispatch" || run.head_branch !== "main" ||
    run.status !== "completed" || run.conclusion !== "success" || run.run_attempt !== runAttempt) {
  throw new Error("Only the exact successful Pages workflow_dispatch attempt on main can be recorded.");
}
if (!/^\d+$/.test(String(run.id)) || !/^[a-f0-9]{40}$/.test(run.head_sha ?? "") ||
    !/^https:\/\//.test(run.html_url ?? "") || !Number.isFinite(Date.parse(run.updated_at ?? ""))) {
  throw new Error("Pages workflow run metadata is incomplete or malformed.");
}
if (evidence.schemaVersion !== 1 || evidence.sourceRepository !== "relgeo/relgeo.github.io" ||
    evidence.workflowPath !== workflowPath || String(evidence.runId) !== String(run.id) ||
    evidence.runAttempt !== runAttempt || evidence.workflowEvent !== run.event ||
    evidence.workflowBranch !== `refs/heads/${run.head_branch}` || evidence.workflowHeadSha !== run.head_sha ||
    evidence.deploymentEnvironment !== "github-pages" || evidence.publicSmoke !== "passed") {
  throw new Error("The Pages evidence artifact does not match the provider's completed workflow run.");
}
for (const [label, revision] of Object.entries({
  acceptedRootRevision: evidence.acceptedRootRevision,
  websiteRevision: evidence.websiteRevision,
  playgroundRevision: evidence.playgroundRevision,
  specRevision: evidence.specRevision,
})) {
  if (!/^[a-f0-9]{40}$/.test(revision ?? "")) throw new Error(`Invalid ${label} in Pages evidence.`);
}
const publicUrl = new URL(evidence.publicUrl ?? "");
if (publicUrl.protocol !== "https:" || publicUrl.hostname !== "relgeo.github.io") {
  throw new Error("Pages evidence must point to the canonical public website.");
}

// Confirm the accepted root SHA is still in main history and that its baseline
// names the exact site, Playground, and spec revisions recorded by Pages.
execFileSync("git", ["merge-base", "--is-ancestor", evidence.acceptedRootRevision, "HEAD"]);
const baselineText = execFileSync("git", ["show", `${evidence.acceptedRootRevision}:docs/integration-baseline.json`], { encoding: "utf8" });
const baseline = JSON.parse(baselineText);
const baselineRevisions = Object.fromEntries((baseline.submodules ?? []).map((entry) => [entry.path, entry.revision]));
for (const [path, revision] of Object.entries({
  "relgeo.github.io": evidence.websiteRevision,
  playground: evidence.playgroundRevision,
  spec: evidence.specRevision,
})) {
  if (baselineRevisions[path] !== revision) {
    throw new Error(`Pages revision ${path} does not match accepted root baseline: ${revision} != ${baselineRevisions[path]}`);
  }
}

const expectedEvidenceArtifact = `pages-deployment-evidence-${run.id}-${runAttempt}`;
const selectedArtifacts = artifactPayload.artifacts.filter((artifact) =>
  artifact.name === expectedEvidenceArtifact || artifact.name === "github-pages");
if (!selectedArtifacts.some((artifact) => artifact.name === expectedEvidenceArtifact)) {
  throw new Error(`Provider metadata is missing ${expectedEvidenceArtifact}.`);
}
const artifacts = selectedArtifacts.map((artifact) => {
  if (!/^\d+$/.test(String(artifact.id)) || !/^sha256:[a-f0-9]{64}$/.test(artifact.digest ?? "") ||
      !Number.isFinite(Date.parse(artifact.expires_at ?? ""))) {
    throw new Error(`Artifact ${artifact.name ?? artifact.id ?? "(unknown)"} lacks valid provider digest/expiry metadata.`);
  }
  return {
    repository: "relgeo/relgeo.github.io",
    runId: String(run.id),
    artifactId: String(artifact.id),
    name: artifact.name,
    digest: artifact.digest,
    expiresAt: new Date(artifact.expires_at).toISOString(),
  };
});

const scope = `pages-deployment:${evidence.acceptedRootRevision}`;
const proofIdentity = {
  repository: "relgeo/relgeo.github.io",
  workflowPath,
  runId: String(run.id),
  headSha: run.head_sha,
  scope,
};
const identityTuple = [proofIdentity.repository, workflowPath, proofIdentity.runId, proofIdentity.headSha, scope].join("|");
const proofId = `sha256:${createHash("sha256").update(identityTuple).digest("hex")}`;
const record = {
  schemaVersion: 1,
  recordType: "relgeo-workflow-evidence/v1",
  proofIdentity,
  proofId,
  correlationId: `relgeo-pages-${evidence.acceptedRootRevision.slice(0, 12)}`,
  recordedAt: new Date(run.updated_at).toISOString(),
  source: {
    repository: "relgeo/relgeo.github.io",
    workflowPath,
    runId: String(run.id),
    runUrl: run.html_url,
    event: run.event,
    branch: run.head_branch,
    headSha: run.head_sha,
    conclusion: run.conclusion,
  },
  acceptedRootRevision: evidence.acceptedRootRevision,
  relatedRevisions: [
    { repository: "relgeo/relgeo.github.io", revision: evidence.websiteRevision, role: "website-source" },
    { repository: "relgeo/playground", revision: evidence.playgroundRevision, role: "embedded-playground" },
    { repository: "relgeo/spec", revision: evidence.specRevision, role: "language-specification" },
  ],
  scope: "Successful GitHub Pages deployment and canonical public smoke test for the exact accepted root baseline.",
  evidenceClass: "deployment",
  deployment: {
    environment: evidence.deploymentEnvironment,
    url: publicUrl.href,
    publicSmoke: evidence.publicSmoke,
  },
  artifacts,
  supersedes: null,
  claimLimit: "Proves this Pages workflow attempt completed deployment and its public smoke test for the recorded baseline. It does not prove every public route, browser, or consumer integration, and the raw provider artifacts expire.",
};

await mkdir(ledgerDir, { recursive: true });
const destination = resolve(ledgerDir, `pages-deployment-${run.id}.json`);
let created = false;
try {
  const existing = JSON.parse(await readFile(destination, "utf8"));
  if (existing.proofId !== proofId || existing.proofIdentity?.headSha !== run.head_sha) {
    throw new Error(`Existing ledger record ${destination} conflicts with this Pages workflow run.`);
  }
} catch (error) {
  if (error.code !== "ENOENT") throw error;
  await writeFile(destination, `${JSON.stringify(record, null, 2)}\n`, { flag: "wx" });
  created = true;
}

const outputPath = process.env.GITHUB_OUTPUT;
if (outputPath) await appendFile(outputPath, `created=${created}\nrecord=${destination}\n`);
console.log(created ? `Created ${destination}` : `Existing proof ${proofId} is already recorded; left it unchanged.`);
