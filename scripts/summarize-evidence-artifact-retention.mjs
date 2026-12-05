#!/usr/bin/env node

import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { classifyArtifact, countProviderStatuses } from "./evidence-artifact-retention.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const options = new Map();
for (const argument of process.argv.slice(2)) {
  if (argument === "--") continue;
  const match = /^--([^=]+)=(.*)$/.exec(argument);
  if (!match) throw new Error(`Expected --name=value, received ${argument}`);
  options.set(match[1], match[2]);
}

for (const name of options.keys()) {
  if (!["ledger-dir", "as-of", "output", "provider-audit"].includes(name)) {
    throw new Error(`Unknown option --${name}`);
  }
}

const asOfInput = options.get("as-of") ?? new Date().toISOString();
const asOfMilliseconds = Date.parse(asOfInput);
if (!Number.isFinite(asOfMilliseconds)) throw new Error(`Invalid --as-of timestamp: ${asOfInput}`);
const asOf = new Date(asOfMilliseconds).toISOString();
const providerAuditEnabled = options.get("provider-audit") === "true";
if (options.has("provider-audit") && !["true", "false"].includes(options.get("provider-audit"))) {
  throw new Error("--provider-audit must be true or false");
}
const ledgerDirectory = resolve(root, options.get("ledger-dir") ?? "docs/evidence/ledger");
const files = (await readdir(ledgerDirectory)).filter((file) =>
  file.endsWith(".json") && !/^schema-v\d+\.json$/.test(file)).sort();

const records = [];
const counts = { withinDeclaredRetention: 0, pastDeclaredExpiry: 0, noArtifacts: 0 };
const referencedRepositories = new Set();
const artifactReferences = [];
const providerAudits = new Map();

async function queryRepositoryArtifacts(repository, token) {
  const [owner, name, ...extra] = repository.split("/");
  if (!owner || !name || extra.length) throw new Error("invalid-repository");
  const artifacts = new Map();
  for (let page = 1; page <= 100; page += 1) {
    const response = await fetch(
      `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(name)}/actions/artifacts?per_page=100&page=${page}`,
      {
        headers: {
          Accept: "application/vnd.github+json",
          Authorization: `Bearer ${token}`,
          "X-GitHub-Api-Version": "2022-11-28",
        },
        signal: AbortSignal.timeout(15_000),
      },
    );
    if (!response.ok) throw new Error(`http-${response.status}`);
    const body = await response.json();
    if (!Array.isArray(body.artifacts)) throw new Error("invalid-response");
    for (const artifact of body.artifacts) artifacts.set(String(artifact.id), artifact);
    if (body.artifacts.length < 100) return artifacts;
  }
  throw new Error("pagination-limit");
}

for (const file of files) {
  const record = JSON.parse(await readFile(resolve(ledgerDirectory, file), "utf8"));
  if (!Array.isArray(record.artifacts)) throw new Error(`${file}: artifacts must be an array`);

  const artifacts = record.artifacts.map((artifact, index) => {
    const expiryValue = artifact?.expiresAt;
    const expiresAtMilliseconds = Date.parse(expiryValue ?? "");
    if (typeof expiryValue !== "string" || !expiryValue.endsWith("Z") || !Number.isFinite(expiresAtMilliseconds)) {
      throw new Error(`${file}: artifacts[${index}].expiresAt is invalid`);
    }
    const declaredStatus = expiresAtMilliseconds <= asOfMilliseconds
      ? "past-declared-expiry"
      : "within-declared-retention";
    if (declaredStatus === "past-declared-expiry") counts.pastDeclaredExpiry += 1;
    else counts.withinDeclaredRetention += 1;
    const reference = {
      repository: artifact.repository,
      runId: artifact.runId,
      artifactId: artifact.artifactId,
      name: artifact.name,
      digest: artifact.digest,
      expiresAt: new Date(expiresAtMilliseconds).toISOString(),
      declaredStatus,
    };
    referencedRepositories.add(artifact.repository);
    artifactReferences.push(reference);
    return reference;
  });

  if (artifacts.length === 0) counts.noArtifacts += 1;
  records.push({
    recordFile: file,
    proofId: record.proofId,
    evidenceClass: record.evidenceClass,
    source: record.source ? {
      repository: record.source.repository,
      runId: record.source.runId,
      headSha: record.source.headSha,
    } : null,
    artifacts,
  });
}

if (providerAuditEnabled) {
  const token = process.env.RELGEO_ARTIFACT_AUDIT_TOKEN;
  for (const repository of [...referencedRepositories].sort()) {
    if (!token) {
      providerAudits.set(repository, { status: "unavailable", reason: "token-unavailable" });
      continue;
    }
    try {
      providerAudits.set(repository, {
        status: "available",
        artifacts: await queryRepositoryArtifacts(repository, token),
      });
    } catch (error) {
      providerAudits.set(repository, {
        status: "unavailable",
        reason: error instanceof Error ? error.message.replace(/^http-\d+$/, "http-error") : "unknown-error",
      });
    }
  }
}

const repositoryAudits = [...referencedRepositories].sort().map((repository) => {
  const audit = providerAudits.get(repository);
  return {
    repository,
    status: !providerAuditEnabled ? "not-queried" : audit?.status ?? "unavailable",
    ...(audit?.reason ? { reason: audit.reason } : {}),
  };
});
for (const artifact of artifactReferences) {
  const audit = providerAudits.get(artifact.repository);
  const classified = classifyArtifact({
    artifact,
    asOfMilliseconds,
    providerAudit: !providerAuditEnabled
      ? { status: "not-queried" }
      : audit?.status === "available" ? audit : { status: "unavailable" },
  });
  artifact.providerStatus = classified.providerStatus;
  if (classified.providerDigestMatches !== undefined) artifact.providerDigestMatches = classified.providerDigestMatches;
  if (classified.providerExpiryMatches !== undefined) artifact.providerExpiryMatches = classified.providerExpiryMatches;
  artifact.declaredStatus = classified.declaredStatus;
}

let recordIndex = 0;
for (const record of records) {
  const ledgerArtifactCount = record.artifacts.length;
  record.artifacts = artifactReferences.slice(recordIndex, recordIndex + ledgerArtifactCount);
  recordIndex += ledgerArtifactCount;
}

const report = {
  reportType: "relgeo-evidence-artifact-retention/v2",
  generatedAt: asOf,
  classificationBasis: providerAuditEnabled
    ? "declared-provider-expiry-and-github-artifact-list-metadata"
    : "declared-provider-expiry-metadata",
  providerMetadataChecked: providerAuditEnabled && repositoryAudits.length > 0 &&
    repositoryAudits.every((audit) => audit.status === "available"),
  providerDownloadabilityChecked: false,
  summary: {
    ledgerRecordCount: records.length,
    artifactCount: counts.withinDeclaredRetention + counts.pastDeclaredExpiry,
    ...counts,
    providerStatuses: countProviderStatuses(records),
  },
  repositoryAudits,
  records,
  claimLimit: "Provider statuses reflect GitHub Actions artifact-list metadata at query time. They do not prove artifact bytes can be downloaded; missing metadata does not establish why GitHub no longer lists the artifact; these observations do not invalidate durable ledger records.",
};

const serialized = `${JSON.stringify(report, null, 2)}\n`;
const output = options.get("output");
if (output) {
  const outputPath = resolve(output);
  await mkdir(dirname(outputPath), { recursive: true });
  await writeFile(outputPath, serialized);
} else {
  process.stdout.write(serialized);
}

if (output) {
  const providerSummary = !providerAuditEnabled
    ? "provider metadata not requested"
    : report.providerMetadataChecked ? "provider metadata checked" : "provider metadata incomplete";
  console.log(`Artifact retention summary generated (${report.summary.artifactCount} artifacts; ${counts.pastDeclaredExpiry} past declared expiry; ${providerSummary}).`);
}
