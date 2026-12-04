#!/usr/bin/env node

import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const options = new Map();
for (const argument of process.argv.slice(2)) {
  if (argument === "--") continue;
  const match = /^--([^=]+)=(.*)$/.exec(argument);
  if (!match) throw new Error(`Expected --name=value, received ${argument}`);
  options.set(match[1], match[2]);
}

for (const name of options.keys()) {
  if (!["ledger-dir", "as-of", "output"].includes(name)) {
    throw new Error(`Unknown option --${name}`);
  }
}

const asOfInput = options.get("as-of") ?? new Date().toISOString();
const asOfMilliseconds = Date.parse(asOfInput);
if (!Number.isFinite(asOfMilliseconds)) throw new Error(`Invalid --as-of timestamp: ${asOfInput}`);
const asOf = new Date(asOfMilliseconds).toISOString();
const ledgerDirectory = resolve(root, options.get("ledger-dir") ?? "docs/evidence/ledger");
const files = (await readdir(ledgerDirectory)).filter((file) =>
  file.endsWith(".json") && !/^schema-v\d+\.json$/.test(file)).sort();

const records = [];
const counts = { withinDeclaredRetention: 0, pastDeclaredExpiry: 0, noArtifacts: 0 };
for (const file of files) {
  const record = JSON.parse(await readFile(resolve(ledgerDirectory, file), "utf8"));
  if (!Array.isArray(record.artifacts)) throw new Error(`${file}: artifacts must be an array`);

  const artifacts = record.artifacts.map((artifact, index) => {
    const expiryValue = artifact?.expiresAt;
    const expiresAtMilliseconds = Date.parse(expiryValue ?? "");
    if (typeof expiryValue !== "string" || !expiryValue.endsWith("Z") || !Number.isFinite(expiresAtMilliseconds)) {
      throw new Error(`${file}: artifacts[${index}].expiresAt is invalid`);
    }
    const status = expiresAtMilliseconds <= asOfMilliseconds
      ? "past-declared-expiry"
      : "within-declared-retention";
    if (status === "past-declared-expiry") counts.pastDeclaredExpiry += 1;
    else counts.withinDeclaredRetention += 1;
    return {
      repository: artifact.repository,
      runId: artifact.runId,
      artifactId: artifact.artifactId,
      name: artifact.name,
      digest: artifact.digest,
      expiresAt: new Date(expiresAtMilliseconds).toISOString(),
      status,
    };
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

const report = {
  reportType: "relgeo-evidence-artifact-retention/v1",
  generatedAt: asOf,
  classificationBasis: "declared-provider-expiry-metadata",
  providerAvailabilityChecked: false,
  summary: {
    ledgerRecordCount: records.length,
    artifactCount: counts.withinDeclaredRetention + counts.pastDeclaredExpiry,
    ...counts,
  },
  records,
  claimLimit: "Statuses compare each immutable ledger expiresAt value with generatedAt. They do not query GitHub, prove current artifact availability, or invalidate the durable ledger record.",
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
  console.log(`Artifact retention summary generated (${report.summary.artifactCount} artifacts; ${counts.pastDeclaredExpiry} past declared expiry; provider availability not queried).`);
}
