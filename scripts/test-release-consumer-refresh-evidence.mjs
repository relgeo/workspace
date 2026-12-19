#!/usr/bin/env node

import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const temp = mkdtempSync(path.join(os.tmpdir(), "relgeo-release-consumer-evidence-"));
const updater = path.join(root, "scripts/update-release-consumer-refresh-evidence.mjs");
const fixtureRoot = path.join(temp, "workspace");
const run = (report, recordPath) => spawnSync(process.execPath, [updater, report, recordPath], {
  cwd: fixtureRoot,
  encoding: "utf8",
});

try {
  // Keep the fixture independent of the workspace's current release and lockfiles.
  mkdirSync(path.join(fixtureRoot, "docs"), { recursive: true });
  mkdirSync(path.join(fixtureRoot, "relgeo.github.io"), { recursive: true });
  const revision = "a".repeat(40);
  writeFileSync(path.join(fixtureRoot, "docs/repository-dependency-graph.json"), JSON.stringify({
    nodes: [{ path: "relgeo.github.io", repository: "relgeo/relgeo.github.io" }],
  }));
  writeFileSync(path.join(fixtureRoot, "docs/integration-baseline.json"), JSON.stringify({
    submodules: [{ path: "relgeo.github.io", revision }],
  }));
  const lockfilePath = path.join(fixtureRoot, "relgeo.github.io/pnpm-lock.yaml");
  writeFileSync(lockfilePath, "packages:\n  '@relgeo/renderer-svg@0.5.3': {}\n");
  const git = (...args) => execFileSync("git", args, { cwd: fixtureRoot, encoding: "utf8" }).trim();
  git("init", "--quiet");
  git("add", "docs");
  git("update-index", "--add", "--cacheinfo", `160000,${revision},relgeo.github.io`);
  git("-c", "user.name=RelGeo Test", "-c", "user.email=test@example.com", "commit", "--quiet", "-m", "Fixture");
  const source = {
    releaseVersion: "0.5.4", status: "planned",
    consumers: [
      { path: "playground", name: "relgeo-playground", version: "0.4.0", status: "pending" },
      { path: "relgeo.github.io", name: "relgeo-docs-site", version: "0.5.0", status: "pending" },
    ],
    packagePlan: [{ name: "@relgeo/renderer-svg", targetVersion: "0.5.3" }],
    evidence: { downstreamRefresh: { status: "pending", pullRequests: [], rootSyncPullRequests: [] } },
  };
  const recordPath = path.join(temp, "0.5.4.json");
  writeFileSync(recordPath, `${JSON.stringify(source, null, 2)}\n`);

  const readiness = {
    schemaVersion: 1,
    state: "ready",
    releaseVersion: "0.5.4",
    releaseRecord: recordPath,
    acceptedRootRevision: git("rev-parse", "HEAD"),
    rootIntegration: { runId: "12345", runUrl: "https://github.com/relgeo/workspace/actions/runs/12345", headSha: "", conclusion: "success" },
    verifiedConsumers: [{
      path: "relgeo.github.io",
      repository: "relgeo/relgeo.github.io",
      name: "relgeo-docs-site",
      version: "0.5.0",
      revision,
      packages: [{ name: "@relgeo/renderer-svg", version: "0.5.3" }],
      childCiRunId: "23456",
      childCiRunUrl: "https://github.com/relgeo/relgeo.github.io/actions/runs/23456",
      childCiConclusion: "success",
      childCiHeadSha: revision,
    }],
  };
  readiness.rootIntegration.headSha = readiness.acceptedRootRevision;
  const readinessPath = path.join(temp, "readiness.json");
  writeFileSync(readinessPath, `${JSON.stringify(readiness, null, 2)}\n`);

  const first = run(readinessPath, recordPath);
  assert.equal(first.status, 0, first.stderr || first.stdout);
  const updated = JSON.parse(readFileSync(recordPath, "utf8"));
  assert.equal(updated.consumers.find((entry) => entry.path === "relgeo.github.io").status, "verified");
  assert.equal(updated.consumers.find((entry) => entry.path === "playground").status, "pending");
  assert.equal(updated.evidence.downstreamRefresh.status, "pending");
  assert.equal(updated.evidence.downstreamRefresh.consumerRevisions[0].revision, revision);

  const beforeIdempotent = readFileSync(recordPath, "utf8");
  const second = run(readinessPath, recordPath);
  assert.equal(second.status, 0, second.stderr || second.stdout);
  assert.match(second.stdout, /already current/);
  assert.equal(readFileSync(recordPath, "utf8"), beforeIdempotent);

  const invalid = structuredClone(readiness);
  invalid.verifiedConsumers[0].packages[0].version = "0.5.2";
  const invalidPath = path.join(temp, "invalid-readiness.json");
  writeFileSync(invalidPath, `${JSON.stringify(invalid, null, 2)}\n`);
  const rejected = run(invalidPath, recordPath);
  assert.notEqual(rejected.status, 0);
  assert.match(rejected.stderr, /does not match the planned release target/);
  assert.equal(readFileSync(recordPath, "utf8"), beforeIdempotent);

  const wrongRecord = structuredClone(readiness);
  wrongRecord.releaseRecord = `${temp}/unrelated.json`;
  const wrongRecordPath = path.join(temp, "wrong-record-readiness.json");
  writeFileSync(wrongRecordPath, `${JSON.stringify(wrongRecord, null, 2)}\n`);
  const pathRejected = run(wrongRecordPath, recordPath);
  assert.notEqual(pathRejected.status, 0);
  assert.match(pathRejected.stderr, /does not match the selected record path/);
  assert.equal(readFileSync(recordPath, "utf8"), beforeIdempotent);

  writeFileSync(lockfilePath, "packages:\n  '@relgeo/renderer-svg@0.5.4': {}\n");
  const lockfileRejected = run(readinessPath, recordPath);
  assert.notEqual(lockfileRejected.status, 0);
  assert.match(lockfileRejected.stderr, /lockfile does not resolve/);
  assert.equal(readFileSync(recordPath, "utf8"), beforeIdempotent);

  console.log("Release consumer evidence updater: 5 checks passed (record, idempotence, wrong target, wrong path and mismatched lockfile).");
} finally {
  rmSync(temp, { recursive: true, force: true });
}
