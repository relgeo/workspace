#!/usr/bin/env node

import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import process from "node:process";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const generator = path.join(root, "scripts", "summarize-root-pages-stage-evidence.mjs");
const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), "relgeo-root-pages-summary-"));
const ledger = path.join(tempRoot, "ledger");
const releases = path.join(tempRoot, "releases");
const output = path.join(tempRoot, "summary.json");
fs.mkdirSync(ledger, { recursive: true });
fs.mkdirSync(releases, { recursive: true });

function writeRecord(filename, record) {
  fs.writeFileSync(path.join(ledger, filename), `${JSON.stringify(record, null, 2)}\n`);
}
function integrationRecord({ revision = "a".repeat(40), scope = "Full Root Integration; all required gates passed, with intentionally skipped jobs listed in gates.", runId = "101", refresh = "success" } = {}) {
  return {
    recordType: "relgeo-workflow-evidence/v3",
    recordedAt: `2026-12-02T00:00:${String(runId).slice(-2).padStart(2, "0")}.000Z`,
    acceptedRootRevision: revision,
    scope,
    source: {
      repository: "relgeo/workspace",
      workflowPath: ".github/workflows/integration.yml",
      event: "push",
      branch: "main",
      runId,
      runUrl: `https://github.com/relgeo/workspace/actions/runs/${runId}`,
      conclusion: "success",
    },
    gates: [
      { name: "verify", conclusion: "success" },
      { name: "public", conclusion: scope.startsWith("Planning-only") ? "skipped" : "success" },
      { name: "flutter-linux", conclusion: scope.startsWith("Planning-only") ? "skipped" : "success" },
      { name: "Refresh Pages from accepted baseline", conclusion: refresh },
    ],
  };
}
function pagesRecord({ revision = "a".repeat(40), runId = "201" } = {}) {
  return {
    recordType: "relgeo-workflow-evidence/v2",
    recordedAt: "2026-12-02T00:01:00.000Z",
    acceptedRootRevision: revision,
    source: {
      repository: "relgeo/relgeo.github.io",
      workflowPath: ".github/workflows/pages.yml",
      runId,
      runUrl: `https://github.com/relgeo/relgeo.github.io/actions/runs/${runId}`,
      conclusion: "success",
    },
    deployment: { url: "https://relgeo.github.io/", publicSmoke: "passed" },
  };
}
function run(releaseDirectory = path.join(root, "docs/releases")) {
  const result = spawnSync(process.execPath, [generator, `--ledger=${ledger}`, `--releases=${releaseDirectory}`, `--output=${output}`], {
    cwd: root,
    env: {
      ...process.env,
      GITHUB_REPOSITORY: "relgeo/workspace",
      GITHUB_WORKFLOW: "Integration",
      GITHUB_EVENT_NAME: "push",
      GITHUB_REF: "refs/heads/main",
      GITHUB_SHA: "f".repeat(40),
      GITHUB_RUN_ID: "999",
      GITHUB_RUN_ATTEMPT: "2",
      JOB_STATUS: "failure",
    },
    encoding: "utf8",
  });
  assert.equal(result.status, 0, result.stderr || result.stdout);
  return JSON.parse(fs.readFileSync(output, "utf8"));
}
function clearLedger() {
  for (const file of fs.readdirSync(ledger)) fs.rmSync(path.join(ledger, file));
}

writeRecord("integration-101.json", integrationRecord());
writeRecord("pages-deployment-201.json", pagesRecord());
let report = run();
assert.equal(report.contract, "root-downstream-stage-summary-v2");
assert.equal(report.status, "pass");
assert.equal(report.alignment, "exact");
assert.equal(report.stages.rootIntegration.status, "pass");
assert.equal(report.stages.pages.status, "pass");
assert.equal(report.stages.pages.run.id, "201");
assert.equal(report.generatedFor.runId, "999");
assert.equal(report.generatedFor.revision, "f".repeat(40));
assert.equal(report.generatedFor.jobStatus, "failure");

clearLedger();
writeRecord("integration-101.json", integrationRecord());
writeRecord("pages-deployment-201.json", { ...pagesRecord(), deployment: { url: "https://relgeo.github.io/", publicSmoke: "failed" } });
report = run();
assert.equal(report.status, "not_verified");
assert.equal(report.stages.pages.status, "not_verified");

clearLedger();
writeRecord("integration-101.json", integrationRecord());
writeRecord("pages-deployment-201.json", pagesRecord());
writeRecord("integration-102.json", integrationRecord({
  revision: "d".repeat(40),
  runId: "102",
  scope: "Planning-only Root Integration; static contracts passed, while product, public, and platform gates were skipped.",
  refresh: "success",
}));
report = run();
assert.equal(report.status, "pass");
assert.equal(report.acceptedRootRevision, "a".repeat(40));
assert.equal(report.stages.pages.status, "pass");
assert.equal(report.latestIntegrationRun.scope, "planning");

clearLedger();
writeRecord("integration-102.json", integrationRecord({ runId: "102", refresh: "skipped" }));
report = run();
assert.equal(report.status, "not_applicable");
assert.equal(report.stages.pages.status, "not_applicable");
assert.equal(report.stages.rootIntegration.gates.at(-1).status, "not_applicable");

clearLedger();
writeRecord("integration-103.json", integrationRecord({
  runId: "103",
  scope: "Planning-only Root Integration; static contracts passed, while product, public, and platform gates were skipped.",
  refresh: "success",
}));
report = run();
assert.equal(report.status, "not_applicable");
assert.equal(report.stages.pages.status, "not_applicable");
assert.equal(report.stages.rootIntegration.gates.find((gate) => gate.name === "public").status, "not_applicable");

clearLedger();
writeRecord("integration-104.json", integrationRecord({ runId: "104", refresh: "success" }));
report = run();
assert.equal(report.status, "pending");
assert.equal(report.stages.pages.status, "awaiting_evidence");
assert.equal(report.alignment, "pending");

clearLedger();
writeRecord("integration-105.json", integrationRecord({ runId: "105", refresh: "success" }));
writeRecord("pages-deployment-other-root.json", pagesRecord({ revision: "b".repeat(40), runId: "205" }));
report = run();
assert.equal(report.stages.pages.status, "awaiting_evidence");
assert.equal(report.stages.pages.run, null);
assert.equal(report.alignment, "pending");

clearLedger();
writeRecord("pages-deployment-206.json", pagesRecord({ revision: "c".repeat(40), runId: "206" }));
report = run();
assert.equal(report.status, "not_verified");
assert.equal(report.stages.rootIntegration.status, "not_verified");
assert.equal(report.stages.pages.status, "not_verified");

const missingLedger = path.join(tempRoot, "missing-ledger");
const missingOutput = path.join(tempRoot, "missing-summary.json");
const missing = spawnSync(process.execPath, [generator, `--ledger=${missingLedger}`, `--output=${missingOutput}`], {
  cwd: root,
  encoding: "utf8",
});
assert.equal(missing.status, 0, missing.stderr || missing.stdout);
const missingReport = JSON.parse(fs.readFileSync(missingOutput, "utf8"));
assert.equal(missingReport.status, "not_verified");
assert.equal(missingReport.stages.rootIntegration.status, "not_verified");

clearLedger();
for (const file of fs.readdirSync(releases)) fs.rmSync(path.join(releases, file));
writeRecord("integration-107.json", integrationRecord({ runId: "107" }));
writeRecord("pages-deployment-207.json", pagesRecord({ runId: "207" }));
fs.writeFileSync(path.join(releases, "0.5.5.json"), `${JSON.stringify({
  releaseVersion: "0.5.5",
  recordedAt: "2026-12-02",
  status: "completed",
  consumers: [{ path: "playground", name: "relgeo-playground", status: "verified" }],
  evidence: {
    registryVerification: { status: "passed", changedPackageGitHeadsMatch: true },
    downstreamRefresh: {
      status: "verified",
      consumerRevisions: [{
        path: "playground",
        revision: "a".repeat(40),
        childCiRunId: "301",
        childCiConclusion: "success",
        acceptedRootRevision: "a".repeat(40),
        rootIntegrationRunId: "107",
        rootIntegrationConclusion: "success",
        status: "verified",
      }],
      acceptedRootIntegrations: [{ runId: "107", revision: "a".repeat(40), status: "passed" }],
    },
    pagesDeployment: { status: "passed", acceptedRootRevision: "a".repeat(40), publicSmoke: "passed", url: "https://relgeo.github.io/" },
  },
}, null, 2)}\n`);
report = run(releases);
assert.equal(report.stages.latestRelease.status, "pass");
assert.equal(report.stages.latestRelease.downstreamRefresh.status, "pass");
assert.equal(report.stages.latestRelease.downstreamRefresh.consumerRevisions[0].status, "verified");
const providerRecordPath = path.join(releases, "0.5.5.json");
const providerRecord = JSON.parse(fs.readFileSync(providerRecordPath, "utf8"));
providerRecord.evidence.downstreamRefresh.acceptedRootIntegrations[0].runId = "108";
fs.writeFileSync(providerRecordPath, `${JSON.stringify(providerRecord, null, 2)}\n`);
report = run(releases);
assert.equal(report.stages.latestRelease.downstreamRefresh.status, "not_verified");
assert.equal(report.stages.latestRelease.status, "not_verified");

fs.rmSync(tempRoot, { recursive: true, force: true });
console.log("Root-to-Pages stage summary tests passed: legacy and provider-backed consumer evidence, root-run binding, exact alignment, not-applicable scopes, pending deployment evidence, revision mismatch, and missing Integration record.");
