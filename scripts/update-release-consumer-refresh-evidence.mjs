#!/usr/bin/env node

import { execFileSync } from "node:child_process";
import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

const [readinessPath, releaseRecordPath] = process.argv.slice(2);
if (!readinessPath || !releaseRecordPath) {
  console.error("Usage: node scripts/update-release-consumer-refresh-evidence.mjs <readiness.json> <release-record.json>");
  process.exit(2);
}

const readiness = JSON.parse(await readFile(readinessPath, "utf8"));
const recordPath = resolve(releaseRecordPath);
const record = JSON.parse(await readFile(recordPath, "utf8"));
const fail = (message) => { throw new Error(message); };
const isSha = (value) => /^[a-f0-9]{40}$/.test(value ?? "");

if (readiness.schemaVersion !== 1 || readiness.state !== "ready") fail("Readiness report is not a ready v1 report.");
if (record.status !== "planned" || record.releaseVersion !== readiness.releaseVersion) {
  fail("Only the matching planned release record may be updated automatically.");
}
if (resolve(readiness.releaseRecord ?? "") !== recordPath) {
  fail("Readiness report release record does not match the selected record path.");
}
if (!isSha(readiness.acceptedRootRevision) || readiness.rootIntegration?.conclusion !== "success" ||
    readiness.rootIntegration?.headSha !== readiness.acceptedRootRevision || !/^\d+$/.test(String(readiness.rootIntegration?.runId))) {
  fail("Readiness report does not bind a successful Root Integration run to its exact accepted root revision.");
}
if (execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim() !== readiness.acceptedRootRevision ||
    typeof readiness.rootIntegration?.runUrl !== "string" ||
    !readiness.rootIntegration.runUrl.startsWith(`https://github.com/relgeo/workspace/actions/runs/${readiness.rootIntegration.runId}`)) {
  fail("Readiness report does not match this checked-out root commit and its provider run URL.");
}
if (!Array.isArray(readiness.verifiedConsumers) || readiness.verifiedConsumers.length === 0) {
  fail("Readiness report has no verified consumer revisions.");
}

const consumersByPath = new Map((record.consumers ?? []).map((entry) => [entry.path, entry]));
const packageTargets = new Map((record.packagePlan ?? []).map((entry) => [entry.name, entry.targetVersion]));
const graphByPath = new Map((JSON.parse(await readFile("docs/repository-dependency-graph.json", "utf8")).nodes ?? [])
  .map((entry) => [entry.path, entry]));
const baselineByPath = new Map((JSON.parse(await readFile("docs/integration-baseline.json", "utf8")).submodules ?? [])
  .map((entry) => [entry.path, entry]));
const priorEvidence = record.evidence?.downstreamRefresh ?? { pullRequests: [], rootSyncPullRequests: [] };
const revisionEvidence = new Map((priorEvidence.consumerRevisions ?? []).map((entry) => [entry.path, entry]));
const seenConsumerPaths = new Set();
let changed = false;

for (const consumer of readiness.verifiedConsumers) {
  if (seenConsumerPaths.has(consumer.path)) fail(`Readiness report repeats consumer ${consumer.path}.`);
  seenConsumerPaths.add(consumer.path);
  const planned = consumersByPath.get(consumer.path);
  if (!planned || planned.name !== consumer.name || planned.version !== consumer.version) {
    fail(`Consumer ${consumer.path} does not match the release record identity.`);
  }
  if (graphByPath.get(consumer.path)?.repository !== consumer.repository) {
    fail(`Consumer ${consumer.path} repository does not match the accepted dependency graph.`);
  }
  if (!isSha(consumer.revision) || baselineByPath.get(consumer.path)?.revision !== consumer.revision) {
    fail(`Consumer ${consumer.path} revision is not the exact accepted root gitlink/baseline revision.`);
  }
  const gitlink = execFileSync("git", ["ls-tree", "HEAD", consumer.path], { encoding: "utf8" }).trim().split(/\s+/)[2];
  if (gitlink !== consumer.revision) fail(`Consumer ${consumer.path} gitlink changed during evidence update.`);
  if (!/^\d+$/.test(String(consumer.childCiRunId)) || consumer.childCiConclusion !== "success" ||
      consumer.childCiHeadSha !== consumer.revision || typeof consumer.childCiRunUrl !== "string" ||
      !consumer.childCiRunUrl.startsWith(`https://github.com/${consumer.repository}/actions/runs/${consumer.childCiRunId}`)) {
    fail(`Consumer ${consumer.path} lacks successful child CI evidence for its exact revision.`);
  }
  if (!Array.isArray(consumer.packages) || consumer.packages.length === 0 ||
      consumer.packages.some((pkg) => !pkg.name || !pkg.version)) {
    fail(`Consumer ${consumer.path} has no package-version verification.`);
  }
  for (const pkg of consumer.packages) {
    if (packageTargets.get(pkg.name) !== pkg.version) {
      fail(`${consumer.path} evidence package ${pkg.name}@${pkg.version} does not match the planned release target.`);
    }
  }
  const lockfile = await readFile(resolve(consumer.path, "pnpm-lock.yaml"), "utf8");
  for (const pkg of consumer.packages) {
    const escaped = pkg.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const version = pkg.version.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    if (!new RegExp(`['\"]?${escaped}@${version}(?=['\":])`).test(lockfile)) {
      fail(`${consumer.path} lockfile does not resolve ${pkg.name}@${pkg.version}.`);
    }
  }

  const evidence = {
    path: consumer.path,
    repository: consumer.repository,
    revision: consumer.revision,
    packages: consumer.packages,
    childCiRunId: String(consumer.childCiRunId),
    childCiRunUrl: consumer.childCiRunUrl,
    childCiConclusion: "success",
    acceptedRootRevision: readiness.acceptedRootRevision,
    rootIntegrationRunId: String(readiness.rootIntegration.runId),
    rootIntegrationRunUrl: readiness.rootIntegration.runUrl,
    rootIntegrationConclusion: "success",
    status: "verified",
  };
  const old = revisionEvidence.get(consumer.path);
  if (JSON.stringify(old) !== JSON.stringify(evidence)) {
    revisionEvidence.set(consumer.path, evidence);
    if (planned.status !== "verified") planned.status = "verified";
    changed = true;
  }
}

const downstreamStatus = (record.consumers ?? []).every((entry) => entry.status === "verified") ? "verified" : "pending";
if (priorEvidence.status !== downstreamStatus) changed = true;
const acceptedRootIntegrations = [
  ...(priorEvidence.acceptedRootIntegrations ?? []).filter((entry) => entry.runId !== String(readiness.rootIntegration.runId)),
  {
    runId: String(readiness.rootIntegration.runId),
    runUrl: readiness.rootIntegration.runUrl,
    revision: readiness.acceptedRootRevision,
    status: "passed",
  },
].sort((a, b) => String(a.runId).localeCompare(String(b.runId)));
if (JSON.stringify(priorEvidence.acceptedRootIntegrations ?? []) !== JSON.stringify(acceptedRootIntegrations)) changed = true;

if (!changed) {
  console.log("Release consumer evidence is already current; no record was changed.");
  if (process.env.GITHUB_OUTPUT) await writeFile(process.env.GITHUB_OUTPUT, "changed=false\n");
  process.exit(0);
}

record.evidence ??= {};
record.evidence.downstreamRefresh = {
  ...priorEvidence,
  status: downstreamStatus,
  consumerRevisions: [...revisionEvidence.values()].sort((a, b) => a.path.localeCompare(b.path)),
  acceptedRootIntegrations,
};

await writeFile(recordPath, `${JSON.stringify(record, null, 2)}\n`);
if (process.env.GITHUB_OUTPUT) await writeFile(process.env.GITHUB_OUTPUT, "changed=true\n");
console.log(`Updated verified consumer evidence for ${readiness.verifiedConsumers.map((entry) => entry.path).join(", ")}.`);
