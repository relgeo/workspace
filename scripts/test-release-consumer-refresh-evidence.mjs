#!/usr/bin/env node

import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const temp = mkdtempSync(path.join(os.tmpdir(), "relgeo-release-consumer-evidence-"));
const updater = path.join(root, "scripts/update-release-consumer-refresh-evidence.mjs");
const run = (report, recordPath) => spawnSync(process.execPath, [updater, report, recordPath], {
  cwd: root,
  encoding: "utf8",
});

try {
  const source = JSON.parse(readFileSync(path.join(root, "docs/releases/0.5.4.json"), "utf8"));
  source.status = "planned";
  source.consumers = source.consumers.map((consumer) => ({ ...consumer, status: "pending" }));
  source.evidence.downstreamRefresh.status = "pending";
  const recordPath = path.join(temp, "0.5.4.json");
  writeFileSync(recordPath, `${JSON.stringify(source, null, 2)}\n`);

  const revision = execFileSync("git", ["ls-tree", "HEAD", "relgeo.github.io"], { cwd: root, encoding: "utf8" })
    .trim().split(/\s+/)[2];
  const readiness = {
    schemaVersion: 1,
    state: "ready",
    releaseVersion: "0.5.4",
    releaseRecord: recordPath,
    acceptedRootRevision: execFileSync("git", ["rev-parse", "HEAD"], { cwd: root, encoding: "utf8" }).trim(),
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

  console.log("Release consumer evidence updater: 4 checks passed (record, idempotence, reject wrong package target and record path).");
} finally {
  rmSync(temp, { recursive: true, force: true });
}
