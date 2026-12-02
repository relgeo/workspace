#!/usr/bin/env node

import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
function option(name, fallback) {
  const prefix = `--${name}=`;
  const value = process.argv.find((argument) => argument.startsWith(prefix));
  return value ? value.slice(prefix.length) : fallback;
}

const ledgerDirectory = path.resolve(root, option("ledger", "docs/evidence/ledger"));
const outputPath = path.resolve(root, option("output", ".local/root-pages-stage-summary.json"));
let jsonFiles = [];
try {
  jsonFiles = (await readdir(ledgerDirectory)).filter((file) => file.endsWith(".json"));
} catch (error) {
  if (error.code !== "ENOENT") throw error;
}
const records = [];
for (const file of jsonFiles) {
  let record;
  try {
    record = JSON.parse(await readFile(path.join(ledgerDirectory, file), "utf8"));
  } catch {
    continue;
  }
  if (record && typeof record === "object") records.push(record);
}

const integrations = records.filter((record) =>
  record.source?.repository === "relgeo/workspace" &&
  record.source?.workflowPath === ".github/workflows/integration.yml" &&
  record.source?.event === "push" &&
  record.source?.branch === "main" &&
  /^[a-f0-9]{40}$/.test(record.acceptedRootRevision ?? ""),
).sort((a, b) => Date.parse(a.recordedAt ?? "") - Date.parse(b.recordedAt ?? "") ||
  Number(a.source.runId) - Number(b.source.runId));

function scopeKind(record) {
  const value = record?.scope ?? "";
  if (/^Planning-only Root Integration/.test(value)) return "planning";
  if (/^Evidence-only Root Integration/.test(value)) return "evidence";
  if (/^Pages-surface-only Root Integration/.test(value)) return "pages";
  if (/^Full Root Integration/.test(value)) return "full";
  return "unknown";
}

function normalizeGate(gate, kind) {
  if (gate.conclusion === "success") return { ...gate, status: "pass" };
  if (gate.conclusion === "skipped" && kind !== "full") {
    return { ...gate, status: "not_applicable" };
  }
  if (gate.conclusion === "skipped" && /refresh pages from accepted baseline/i.test(gate.name)) {
    return { ...gate, status: "not_applicable" };
  }
  return { ...gate, status: "not_verified" };
}

const latestIntegration = integrations.at(-1) ?? null;
const latestProductIntegration = integrations
  .filter((record) => ["full", "pages"].includes(scopeKind(record)))
  .at(-1) ?? null;
// Planning/evidence-only commits must not make the last product graph disappear
// from the current root-to-Pages view. They remain visible as a separate latest run.
const selectedIntegration = latestProductIntegration ?? latestIntegration;
const kind = scopeKind(selectedIntegration);
const normalizedGates = Array.isArray(selectedIntegration?.gates)
  ? selectedIntegration.gates.map((gate) => normalizeGate(gate, kind))
  : [];
const integrationStatus = selectedIntegration?.source?.conclusion === "success" && normalizedGates.length > 0 &&
  normalizedGates.every((gate) => gate.status === "pass" || gate.status === "not_applicable")
  ? "pass"
  : "not_verified";
const pagesRefreshGate = normalizedGates.find((gate) => /refresh pages from accepted baseline/i.test(gate.name));
const rootRevision = selectedIntegration?.acceptedRootRevision ?? null;

const matchingPages = records.filter((record) =>
  record.source?.repository === "relgeo/relgeo.github.io" &&
  record.source?.workflowPath === ".github/workflows/pages.yml" &&
  record.acceptedRootRevision === rootRevision,
).sort((a, b) => Date.parse(a.recordedAt ?? "") - Date.parse(b.recordedAt ?? "") ||
  Number(a.source.runId) - Number(b.source.runId));
const latestPages = matchingPages.at(-1) ?? null;
let pagesStatus;
if (latestPages) {
  pagesStatus = latestPages.source?.conclusion === "success" &&
      latestPages.deployment?.publicSmoke === "passed" && latestPages.deployment?.url
    ? "pass"
    : "not_verified";
} else if (kind === "planning" || kind === "evidence" || pagesRefreshGate?.status === "not_applicable") {
  pagesStatus = "not_applicable";
} else if (pagesRefreshGate?.status === "pass") {
  pagesStatus = "awaiting_evidence";
} else {
  pagesStatus = "not_verified";
}

const alignment = latestPages
  ? (latestPages.acceptedRootRevision === rootRevision ? "exact" : "mismatch")
  : pagesStatus === "not_applicable" ? "not_applicable"
    : pagesStatus === "awaiting_evidence" ? "pending"
      : "not_verified";
const overallStatus = integrationStatus !== "pass" ? "not_verified"
  : pagesStatus === "pass" ? "pass"
    : pagesStatus === "not_applicable" ? "not_applicable"
      : pagesStatus === "awaiting_evidence" ? "pending"
        : "not_verified";

const report = {
  schemaVersion: 1,
  contract: "root-pages-stage-summary-v1",
  generatedAt: new Date().toISOString(),
  generatedFor: {
    repository: process.env.GITHUB_REPOSITORY ?? null,
    workflow: process.env.GITHUB_WORKFLOW ?? null,
    event: process.env.GITHUB_EVENT_NAME ?? null,
    ref: process.env.GITHUB_REF ?? null,
    revision: process.env.GITHUB_SHA ?? null,
    runId: process.env.GITHUB_RUN_ID ?? null,
    runAttempt: process.env.GITHUB_RUN_ATTEMPT ?? null,
    jobStatus: process.env.JOB_STATUS ?? null,
  },
  status: overallStatus,
  acceptedRootRevision: rootRevision,
  scope: selectedIntegration ? { kind, description: selectedIntegration.scope } : null,
  latestIntegrationRun: latestIntegration ? {
    id: latestIntegration.source.runId,
    acceptedRootRevision: latestIntegration.acceptedRootRevision,
    scope: scopeKind(latestIntegration),
    url: latestIntegration.source.runUrl,
  } : null,
  stages: {
    rootIntegration: {
      status: integrationStatus,
      run: selectedIntegration ? {
        id: selectedIntegration.source.runId,
        url: selectedIntegration.source.runUrl,
        conclusion: selectedIntegration.source.conclusion,
      } : null,
      gates: normalizedGates,
    },
    pages: {
      status: pagesStatus,
      acceptedRootRevision: latestPages?.acceptedRootRevision ?? null,
      run: latestPages ? {
        id: latestPages.source.runId,
        url: latestPages.source.runUrl,
        conclusion: latestPages.source.conclusion,
      } : null,
      deployment: latestPages?.deployment ?? null,
    },
  },
  alignment,
  limitations: [
    "This is a derived status view; the append-only workflow evidence ledger remains the source of proof.",
    "The summary joins only Root Integration and Pages by exact accepted root revision; consumer PRs, release publication, Flutter external runtimes, and capability promotion are outside this report.",
    "The ledger ingests successful canonical runs. Absence of a record means not verified here; it does not prove that a provider run failed.",
  ],
};

await mkdir(path.dirname(outputPath), { recursive: true });
await writeFile(outputPath, `${JSON.stringify(report, null, 2)}\n`, "utf8");
console.log(`Root-to-Pages stage summary: ${report.status}; root=${rootRevision ?? "not-recorded"}; Pages=${pagesStatus}; alignment=${alignment}`);
console.log("Summary is a derived view; evidence ledger remains authoritative.");
