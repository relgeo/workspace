#!/usr/bin/env node

import assert from "node:assert/strict";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { classifyArtifact } from "./evidence-artifact-retention.mjs";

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
  assert.equal(report.reportType, "relgeo-evidence-artifact-retention/v2");
  assert.equal(report.generatedAt, "2030-01-01T00:00:00.000Z");
  assert.equal(report.providerMetadataChecked, false);
  assert.equal(report.providerDownloadabilityChecked, false);
  assert.deepEqual(report.summary, {
    ledgerRecordCount: 4,
    artifactCount: 3,
    withinDeclaredRetention: 1,
    pastDeclaredExpiry: 2,
    noArtifacts: 1,
    providerStatuses: {
      notQueried: 3,
      queryUnavailable: 0,
      listedActive: 0,
      listedExpired: 0,
      notFoundBeforeDeclaredExpiry: 0,
      notListedAfterDeclaredExpiry: 0,
      digestMismatch: 0,
      expiryMismatch: 0,
    },
  });
  const recordsByProofId = new Map(report.records.map((record) => [record.proofId, record]));
  assert.equal(recordsByProofId.get("sha256:current").artifacts[0].declaredStatus, "within-declared-retention");
  assert.equal(recordsByProofId.get("sha256:current").artifacts[0].providerStatus, "not-queried");
  assert.equal(recordsByProofId.get("sha256:expired").artifacts[0].declaredStatus, "past-declared-expiry");
  assert.equal(recordsByProofId.get("sha256:past-expiry").artifacts[0].declaredStatus, "past-declared-expiry");
  assert.equal(recordsByProofId.get("sha256:none").artifacts.length, 0);
  assert.match(report.claimLimit, /do not prove artifact bytes can be downloaded/);

  const sampleArtifact = {
    artifactId: "201",
    digest: `sha256:${"a".repeat(64)}`,
    expiresAt: "2030-01-02T00:00:00.000Z",
  };
  const asOfMilliseconds = Date.parse("2030-01-01T00:00:00Z");
  const providerArtifact = {
    id: 201,
    digest: sampleArtifact.digest,
    expired: false,
    expires_at: sampleArtifact.expiresAt,
  };
  assert.equal(classifyArtifact({
    artifact: sampleArtifact,
    asOfMilliseconds,
    providerAudit: { status: "available", artifacts: new Map([["201", providerArtifact]]) },
  }).providerStatus, "listed-active");
  assert.equal(classifyArtifact({
    artifact: sampleArtifact,
    asOfMilliseconds,
    providerAudit: { status: "available", artifacts: new Map() },
  }).providerStatus, "not-found-before-declared-expiry");
  assert.equal(classifyArtifact({
    artifact: { ...sampleArtifact, expiresAt: "2029-12-31T00:00:00.000Z" },
    asOfMilliseconds,
    providerAudit: { status: "available", artifacts: new Map() },
  }).providerStatus, "not-listed-after-declared-expiry");
  assert.equal(classifyArtifact({
    artifact: sampleArtifact,
    asOfMilliseconds,
    providerAudit: { status: "unavailable" },
  }).providerStatus, "query-unavailable");
  const mismatch = classifyArtifact({
    artifact: sampleArtifact,
    asOfMilliseconds,
    providerAudit: { status: "available", artifacts: new Map([["201", { ...providerArtifact, digest: "sha256:other" }]]) },
  });
  assert.equal(mismatch.providerDigestMatches, false);
  const expiryMismatch = classifyArtifact({
    artifact: sampleArtifact,
    asOfMilliseconds,
    providerAudit: { status: "available", artifacts: new Map([["201", { ...providerArtifact, expires_at: "2030-01-03T00:00:00.000Z" }]]) },
  });
  assert.equal(expiryMismatch.providerExpiryMatches, false);

  const unavailableOutput = join(temporaryDirectory, "provider-unavailable.json");
  const unavailableResult = spawnSync(process.execPath, [
    script,
    `--ledger-dir=${ledgerDirectory}`,
    "--provider-audit=true",
    `--output=${unavailableOutput}`,
  ], {
    encoding: "utf8",
    env: { ...process.env, RELGEO_ARTIFACT_AUDIT_TOKEN: "" },
  });
  assert.equal(unavailableResult.status, 0, unavailableResult.stderr || unavailableResult.stdout);
  const unavailableReport = JSON.parse(await readFile(unavailableOutput, "utf8"));
  assert.equal(unavailableReport.providerMetadataChecked, false);
  assert.equal(unavailableReport.summary.providerStatuses.queryUnavailable, 3);
  assert.deepEqual(unavailableReport.repositoryAudits.map(({ status }) => status), ["unavailable", "unavailable"]);

  await writeFile(join(ledgerDirectory, "invalid.json"), JSON.stringify({ artifacts: [{ expiresAt: "2030-01-01" }] }));
  const invalidResult = spawnSync(process.execPath, [script, `--ledger-dir=${ledgerDirectory}`], { encoding: "utf8" });
  assert.notEqual(invalidResult.status, 0);
  assert.match(invalidResult.stderr, /expiresAt is invalid/);

  console.log("Evidence artifact retention tests passed: declared-expiry boundaries; provider listed, missing and unavailable states; metadata mismatch; malformed UTC metadata; no-artifact records.");
} finally {
  await rm(temporaryDirectory, { recursive: true, force: true });
}
