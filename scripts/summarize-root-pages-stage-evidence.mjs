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
const releasesDirectory = path.resolve(root, option("releases", "docs/releases"));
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
const publicRegistryGate = normalizedGates.find((gate) => /^public$/i.test(gate.name));
const rootRevision = selectedIntegration?.acceptedRootRevision ?? null;
const publicRegistryArtifact = (selectedIntegration?.artifacts ?? []).find((artifact) =>
  artifact.name === "relgeo-public-integration-report",
);
const publicRegistryStatus = publicRegistryGate?.status === "not_applicable"
  ? "not_applicable"
  : publicRegistryGate?.status === "pass" && publicRegistryArtifact
    ? "pass"
    : publicRegistryGate?.status === "pass"
      ? "awaiting_evidence"
      : "not_verified";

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

let releaseFiles = [];
try {
  releaseFiles = (await readdir(releasesDirectory)).filter((file) => /^\d+\.\d+\.\d+\.json$/.test(file));
} catch (error) {
  if (error.code !== "ENOENT") throw error;
}
const releaseRecords = [];
for (const file of releaseFiles) {
  try {
    releaseRecords.push({
      file,
      record: JSON.parse(await readFile(path.join(releasesDirectory, file), "utf8")),
    });
  } catch {
    // Invalid release files remain the responsibility of release-record validation.
  }
}
releaseRecords.sort((a, b) => Date.parse(a.record.recordedAt ?? "") - Date.parse(b.record.recordedAt ?? "") ||
  a.file.localeCompare(b.file));
const latestReleaseEntry = releaseRecords.at(-1) ?? null;
const latestRelease = latestReleaseEntry ? (() => {
  const { file, record } = latestReleaseEntry;
  const evidence = record.evidence ?? {};
  const registry = evidence.registryVerification ?? {};
  const consumers = Array.isArray(record.consumers) ? record.consumers : [];
  const downstream = evidence.downstreamRefresh ?? {};
  const pages = evidence.pagesDeployment ?? {};
  const consumersStatus = consumers.length > 0 && consumers.every((consumer) => consumer.status === "verified")
    ? "pass"
    : consumers.length === 0 ? "not_applicable" : "not_verified";
  const downstreamPullRequests = Array.isArray(downstream.pullRequests) ? downstream.pullRequests : [];
  const rootSyncPullRequests = Array.isArray(downstream.rootSyncPullRequests) ? downstream.rootSyncPullRequests : [];
  const consumerRevisions = Array.isArray(downstream.consumerRevisions) ? downstream.consumerRevisions : [];
  const acceptedRootIntegrations = Array.isArray(downstream.acceptedRootIntegrations) ? downstream.acceptedRootIntegrations : [];
  const legacyDownstreamComplete = downstreamPullRequests.length > 0 &&
      downstreamPullRequests.every((pull) => pull.status === "merged") && rootSyncPullRequests.length > 0 &&
      rootSyncPullRequests.every((pull) => pull.status === "merged");
  const providerDownstreamComplete = consumerRevisions.length > 0 &&
      consumerRevisions.every((entry) => entry.status === "verified" && entry.childCiConclusion === "success" &&
        acceptedRootIntegrations.some(integration => integration.status === "passed" &&
          integration.runId === entry.rootIntegrationRunId && integration.revision === entry.acceptedRootRevision)) &&
      acceptedRootIntegrations.length > 0 && acceptedRootIntegrations.every((entry) => entry.status === "passed");
  const downstreamStatus = downstream.status === "verified" &&
      (legacyDownstreamComplete || providerDownstreamComplete)
    ? "pass"
    : downstream.status === "not_applicable" ? "not_applicable" : "not_verified";
  const pagesStatus = pages.status === "passed" && pages.publicSmoke === "passed"
    ? "pass"
    : pages.status === "not_applicable" ? "not_applicable" : "not_verified";
  const status = record.status === "partial" ? "partial"
    : record.status === "completed" && registry.status === "passed" && consumersStatus === "pass" &&
        downstreamStatus === "pass" && pagesStatus === "pass"
      ? "pass"
      : "not_verified";
  const releaseRootRevision = pages.acceptedRootRevision ?? record.acceptedRootRevision ?? null;
  const rootRelation = !rootRevision || !releaseRootRevision ? "not_recorded"
    : rootRevision === releaseRootRevision ? "exact"
      : "different_revision";

  return {
    status,
    releaseVersion: record.releaseVersion ?? file.replace(/\.json$/, ""),
    recordPath: `docs/releases/${file}`,
    recordedAt: record.recordedAt ?? null,
    publicationMode: record.publicationMode ?? null,
    registry: {
      status: registry.status ?? "not_recorded",
      verifiedAt: registry.verifiedAt ?? null,
      changedPackageGitHeadsMatch: registry.changedPackageGitHeadsMatch ?? null,
    },
    consumers: {
      status: consumersStatus,
      entries: consumers.map(({ path: consumerPath, name, status: consumerStatus }) => ({
        path: consumerPath ?? null,
        name: name ?? null,
        status: consumerStatus ?? "not_recorded",
      })),
    },
    downstreamRefresh: {
      status: downstreamStatus,
      coordinatorRun: downstream.coordinatorRun ?? null,
      pullRequests: downstreamPullRequests.map(({ repository, number, revision, ciRun, status: pullStatus }) => ({
        repository: repository ?? null,
        number: number ?? null,
        revision: revision ?? null,
        ciRun: ciRun ?? null,
        status: pullStatus ?? "not_recorded",
      })),
      rootSyncPullRequests: rootSyncPullRequests
        .map((pull) => ({
          number: pull?.number ?? null,
          revision: pull?.revision ?? null,
          status: pull?.status ?? "not_recorded",
        })),
      consumerRevisions: consumerRevisions.map(({ path: consumerPath, repository, revision, packages, childCiRunId, childCiRunUrl, childCiConclusion, acceptedRootRevision, rootIntegrationRunId, rootIntegrationRunUrl, rootIntegrationConclusion, status: consumerStatus }) => ({
        path: consumerPath ?? null,
        repository: repository ?? null,
        revision: revision ?? null,
        packages: packages ?? [],
        childCiRunId: childCiRunId ?? null,
        childCiRunUrl: childCiRunUrl ?? null,
        childCiConclusion: childCiConclusion ?? null,
        acceptedRootRevision: acceptedRootRevision ?? null,
        rootIntegrationRunId: rootIntegrationRunId ?? null,
        rootIntegrationRunUrl: rootIntegrationRunUrl ?? null,
        rootIntegrationConclusion: rootIntegrationConclusion ?? null,
        status: consumerStatus ?? "not_recorded",
      })),
      acceptedRootIntegrations: acceptedRootIntegrations.map(({ runId, runUrl, revision, status: integrationStatus }) => ({
        runId: runId ?? null,
        runUrl: runUrl ?? null,
        revision: revision ?? null,
        status: integrationStatus ?? "not_recorded",
      })),
    },
    pages: {
      status: pagesStatus,
      run: pages.run ?? null,
      acceptedRootRevision: releaseRootRevision,
      publicSmoke: pages.publicSmoke ?? null,
      url: pages.url ?? null,
    },
    relationToSelectedIntegrationRoot: rootRelation,
  };
})() : {
  status: "not_recorded",
  releaseVersion: null,
  recordPath: null,
  consumers: { status: "not_recorded", entries: [] },
  downstreamRefresh: { status: "not_recorded", pullRequests: [], rootSyncPullRequests: [] },
  pages: { status: "not_recorded", acceptedRootRevision: null, publicSmoke: null, url: null },
  relationToSelectedIntegrationRoot: "not_recorded",
};

const report = {
  schemaVersion: 2,
  contract: "root-downstream-stage-summary-v2",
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
    publicRegistry: {
      status: publicRegistryStatus,
      acceptedRootRevision: rootRevision,
      run: selectedIntegration ? {
        id: selectedIntegration.source.runId,
        url: selectedIntegration.source.runUrl,
        conclusion: publicRegistryGate?.conclusion ?? null,
      } : null,
      artifact: publicRegistryArtifact ? {
        id: publicRegistryArtifact.artifactId,
        name: publicRegistryArtifact.name,
        digest: publicRegistryArtifact.digest,
        expiresAt: publicRegistryArtifact.expiresAt,
        url: `${selectedIntegration.source.runUrl}/artifacts/${publicRegistryArtifact.artifactId}`,
      } : null,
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
    latestRelease,
  },
  alignment,
  limitations: [
    "This is a derived status view; the append-only workflow evidence ledger remains the source of proof.",
    "Root Integration, public-registry integration, and Pages are reported as separate stages. Pages is joined to Root Integration by exact accepted root revision.",
    "The latest release record is summarized separately with its consumer and deployment evidence. It may target a different accepted root; relationToSelectedIntegrationRoot states whether the revisions are exact.",
    "This view does not claim package publication was automated, validate Flutter external runtimes, or promote capability status.",
    "The ledger ingests successful canonical runs. Absence of a record means not verified here; it does not prove that a provider run failed.",
  ],
};

await mkdir(path.dirname(outputPath), { recursive: true });
await writeFile(outputPath, `${JSON.stringify(report, null, 2)}\n`, "utf8");
console.log(`Root downstream stage summary: ${report.status}; root=${rootRevision ?? "not-recorded"}; public=${publicRegistryStatus}; Pages=${pagesStatus}; alignment=${alignment}; release=${latestRelease.status}`);
console.log("Summary is a derived view; evidence ledger remains authoritative.");
