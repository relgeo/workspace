#!/usr/bin/env node

import assert from "node:assert/strict";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const script = fileURLToPath(new URL("./summarize-evidence-artifact-retention.mjs", import.meta.url));
const temporaryDirectory = await mkdtemp(join(tmpdir(), "relgeo-artifact-retention-"));

try {
  const ledgerDirectory = join(temporaryDirectory, "ledger");
  const outputPath = join(temporaryDirectory, "report.json");
  await mkdir(ledgerDirectory, { recursive: true });
  await writeFile(join(ledgerDirectory, "schema-v3.json"), "{}\n");
  await writeFile(join(ledgerDirectory, "current.json"), JSON.stringify({
    proofId: "sha256:current",
    evidenceClass: "canonical-ci",
    source: { repository: "relgeo/workspace", runId: "10", headSha: "a".repeat(40) },
    artifacts: [{
      repository: "relgeo/workspace",
      runId: "10",
      artifactId: "100",
      name: "current",
      digest: `sha256:${"b".repeat(64)}`,
      expiresAt: "2030-01-02T00:00:00Z",
    }],
  }));
  await writeFile(join(ledgerDirectory, "expired.json"), JSON.stringify({
    proofId: "sha256:expired",
    evidenceClass: "deployment",
    source: { repository: "relgeo/relgeo.github.io", runId: "11", headSha: "c".repeat(40) },
    artifacts: [{
      repository: "relgeo/relgeo.github.io",
      runId: "11",
      artifactId: "101",
      name: "deployment",
      digest: `sha256:${"d".repeat(64)}`,
      expiresAt: "2030-01-01T00:00:00Z",
    }],
  }));
  await writeFile(join(ledgerDirectory, "past-expiry.json"), JSON.stringify({
    proofId: "sha256:past-expiry",
    evidenceClass: "canonical-ci",
    source: { repository: "relgeo/workspace", runId: "12", headSha: "e".repeat(40) },
    artifacts: [{
      repository: "relgeo/workspace",
      runId: "12",
      artifactId: "102",
      name: "past-expiry",
      digest: `sha256:${"f".repeat(64)}`,
      expiresAt: "2029-12-31T23:59:59Z",
    }],
  }));
  await writeFile(join(ledgerDirectory, "no-artifacts.json"), JSON.stringify({
    proofId: "sha256:none",
    evidenceClass: "canonical-ci",
    source: null,
    artifacts: [],
  }));

  const result = spawnSync(process.execPath, [
    script,
    "--",
    `--ledger-dir=${ledgerDirectory}`,
    "--as-of=2030-01-01T00:00:00Z",
    `--output=${outputPath}`,
  ], { encoding: "utf8" });
  assert.equal(result.status, 0, result.stderr || result.stdout);
  const report = JSON.parse(await readFile(outputPath, "utf8"));
  assert.equal(report.reportType, "relgeo-evidence-artifact-retention/v1");
  assert.equal(report.generatedAt, "2030-01-01T00:00:00.000Z");
  assert.equal(report.providerAvailabilityChecked, false);
  assert.deepEqual(report.summary, {
    ledgerRecordCount: 4,
    artifactCount: 3,
    withinDeclaredRetention: 1,
    pastDeclaredExpiry: 2,
    noArtifacts: 1,
  });
  const recordsByProofId = new Map(report.records.map((record) => [record.proofId, record]));
  assert.equal(recordsByProofId.get("sha256:current").artifacts[0].status, "within-declared-retention");
  assert.equal(recordsByProofId.get("sha256:expired").artifacts[0].status, "past-declared-expiry");
  assert.equal(recordsByProofId.get("sha256:past-expiry").artifacts[0].status, "past-declared-expiry");
  assert.equal(recordsByProofId.get("sha256:none").artifacts.length, 0);
  assert.match(report.claimLimit, /do not query GitHub/);

  await writeFile(join(ledgerDirectory, "invalid.json"), JSON.stringify({ artifacts: [{ expiresAt: "2030-01-01" }] }));
  const invalidResult = spawnSync(process.execPath, [script, `--ledger-dir=${ledgerDirectory}`], { encoding: "utf8" });
  assert.notEqual(invalidResult.status, 0);
  assert.match(invalidResult.stderr, /expiresAt is invalid/);

  console.log("Evidence artifact retention tests passed: before, at, and after declared expiry; malformed UTC metadata; no-artifact records; explicit provider-availability limit.");
} finally {
  await rm(temporaryDirectory, { recursive: true, force: true });
}
