#!/usr/bin/env node

import { readdir, readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { findSupersedesCycles } from "./evidence-ledger-supersedes.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const ledgerDir = resolve(root, "docs/evidence/ledger");
const failures = [];
const records = [];
const evidenceClasses = new Set(["canonical-ci", "public", "deployment", "manual-owner", "unavailable", "deferred"]);

function fail(file, message) {
  failures.push(`${file}: ${message}`);
}

function isSha(value) {
  return typeof value === "string" && /^[a-f0-9]{40}$/.test(value);
}

function isProofId(value) {
  return typeof value === "string" && /^sha256:[a-f0-9]{64}$/.test(value);
}

function deterministicProofId(identity) {
  const tuple = [identity.repository, identity.workflowPath, identity.runId, identity.headSha, identity.scope].join("|");
  return `sha256:${createHash("sha256").update(tuple).digest("hex")}`;
}

function validTime(value) {
  return typeof value === "string" && Number.isFinite(Date.parse(value)) && value.endsWith("Z");
}

function onlyKeys(file, value, allowed, label) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return;
  for (const key of Object.keys(value)) {
    if (!allowed.has(key)) fail(file, `${label}.${key} is not allowed by the public record format`);
  }
}

function findSensitiveText(value, path = "record") {
  if (typeof value === "string" && /(-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----|\bgh[pousr]_[A-Za-z0-9]{20,}|\bgithub_pat_[A-Za-z0-9_]{20,}|\bAKIA[0-9A-Z]{16}\b)/.test(value)) {
    return path;
  }
  if (Array.isArray(value)) {
    for (const [index, item] of value.entries()) {
      const found = findSensitiveText(item, `${path}[${index}]`);
      if (found) return found;
    }
  } else if (value && typeof value === "object") {
    for (const [key, item] of Object.entries(value)) {
      const found = findSensitiveText(item, `${path}.${key}`);
      if (found) return found;
    }
  }
  return null;
}

try {
  const files = (await readdir(ledgerDir)).filter((file) => file.endsWith(".json") && !/^schema-v\d+\.json$/.test(file)).sort();
  for (const file of files) {
    let record;
    try {
      record = JSON.parse(await readFile(resolve(ledgerDir, file), "utf8"));
    } catch (error) {
      fail(file, `cannot parse JSON (${error.message})`);
      continue;
    }

    const localFailures = failures.length;
    const recordSchemaVersion = record.schemaVersion;
    const commonRecordKeys = ["schemaVersion", "recordType", "proofId", "proofIdentity", "correlationId", "recordedAt", "source", "acceptedRootRevision", "relatedRevisions", "scope", "evidenceClass", "artifacts", "supersedes", "claimLimit"];
    const v3RecordKeys = [...commonRecordKeys, "gates"];
    onlyKeys(file, record, new Set(recordSchemaVersion === 2 ? [...commonRecordKeys, "deployment"] : recordSchemaVersion === 3 ? v3RecordKeys : commonRecordKeys), "record");
    const sensitivePath = findSensitiveText(record);
    if (sensitivePath) fail(file, `credential-like value is prohibited at ${sensitivePath}`);
    const identity = record.proofIdentity;
    onlyKeys(file, identity, new Set(["repository", "workflowPath", "runId", "headSha", "scope"]), "proofIdentity");
    if (![1, 2, 3].includes(recordSchemaVersion) || record.recordType !== `relgeo-workflow-evidence/v${recordSchemaVersion}`) fail(file, "unsupported schemaVersion or recordType");
    if (!identity || typeof identity !== "object") fail(file, "proofIdentity is required");
    else {
      if (!/^[^/]+\/[^/]+$/.test(identity.repository ?? "")) fail(file, "proofIdentity.repository must be owner/repository");
      if (!/^\.github\/workflows\/.+\.ya?ml$/.test(identity.workflowPath ?? "")) fail(file, "proofIdentity.workflowPath is invalid");
      if (!/^\d+$/.test(identity.runId ?? "")) fail(file, "proofIdentity.runId must be a decimal string");
      if (!isSha(identity.headSha)) fail(file, "proofIdentity.headSha must be a full lowercase SHA");
      if (typeof identity.scope !== "string" || identity.scope.trim() === "") fail(file, "proofIdentity.scope is required");
      if (record.proofId !== deterministicProofId(identity)) fail(file, "proofId does not match the deterministic identity hash");
    }

    const source = record.source;
    const sourceKeys = ["repository", "workflowPath", "runId", "runUrl", "event", "branch", "headSha", "conclusion"];
    onlyKeys(file, source, new Set(recordSchemaVersion === 3 ? [...sourceKeys, "runAttempt"] : sourceKeys), "source");
    if (!source || typeof source !== "object") fail(file, "source is required");
    else {
      for (const field of ["repository", "workflowPath", "runId", "event", "branch", "headSha", "conclusion"]) {
        if (typeof source[field] !== "string" || source[field].trim() === "") fail(file, `source.${field} is required`);
      }
      if (!/^https:\/\//.test(source.runUrl ?? "")) fail(file, "source.runUrl must be HTTPS");
      if (!isSha(source.headSha)) fail(file, "source.headSha must be a full lowercase SHA");
      if (identity && (source.repository !== identity.repository || source.workflowPath !== identity.workflowPath || source.runId !== identity.runId || source.headSha !== identity.headSha)) {
        fail(file, "source does not match proofIdentity");
      }
      if (recordSchemaVersion === 3 && (!Number.isInteger(source.runAttempt) || source.runAttempt < 1)) fail(file, "v3 source.runAttempt must be a positive integer");
    }

    if (!/^relgeo-[a-z0-9.-]+$/.test(record.correlationId ?? "")) fail(file, "correlationId must be a stable relgeo-* identifier");
    if (!validTime(record.recordedAt)) fail(file, "recordedAt must be an ISO-8601 UTC timestamp");
    if (!isSha(record.acceptedRootRevision)) fail(file, "acceptedRootRevision must be a full lowercase SHA");
    if (typeof record.scope !== "string" || record.scope.trim() === "") fail(file, "scope is required");
    if (!evidenceClasses.has(record.evidenceClass)) fail(file, "evidenceClass is invalid");
    if (recordSchemaVersion === 2 && (!record.deployment || record.evidenceClass !== "deployment")) fail(file, "v2 records require deployment metadata and deployment evidence class");
    if (recordSchemaVersion === 3) {
      if (record.evidenceClass !== "canonical-ci") fail(file, "v3 records require canonical-ci evidence class");
      if (!Array.isArray(record.gates) || record.gates.length === 0) fail(file, "v3 records require at least one workflow gate");
      else {
        const gateNames = new Set();
        for (const [index, gate] of record.gates.entries()) {
          onlyKeys(file, gate, new Set(["name", "conclusion"]), `gates[${index}]`);
          if (typeof gate.name !== "string" || !gate.name.trim() || !["success", "skipped"].includes(gate.conclusion)) {
            fail(file, `gates[${index}] is invalid`);
          }
          if (gateNames.has(gate.name)) fail(file, `gates contains duplicate name ${gate.name}`);
          gateNames.add(gate.name);
        }
      }
    }
    if (record.deployment !== undefined) {
      onlyKeys(file, record.deployment, new Set(["environment", "url", "publicSmoke"]), "deployment");
      if (typeof record.deployment.environment !== "string" || !record.deployment.environment.trim() ||
          !/^https:\/\//.test(record.deployment.url ?? "") || record.deployment.publicSmoke !== "passed") {
        fail(file, "deployment must contain an environment, HTTPS URL, and passed public smoke result");
      }
    }
    if (!Array.isArray(record.relatedRevisions)) fail(file, "relatedRevisions must be an array");
    else for (const [index, item] of record.relatedRevisions.entries()) {
      onlyKeys(file, item, new Set(["repository", "revision", "role"]), `relatedRevisions[${index}]`);
      if (!/^[^/]+\/[^/]+$/.test(item.repository ?? "") || !isSha(item.revision) || typeof item.role !== "string" || !item.role.trim()) {
        fail(file, `relatedRevisions[${index}] is invalid`);
      }
    }
    if (!Array.isArray(record.artifacts)) fail(file, "artifacts must be an array");
    else for (const [index, item] of record.artifacts.entries()) {
      onlyKeys(file, item, new Set(["repository", "runId", "artifactId", "name", "digest", "expiresAt"]), `artifacts[${index}]`);
      if (!/^[^/]+\/[^/]+$/.test(item.repository ?? "") || !/^\d+$/.test(item.runId ?? "") || !/^\d+$/.test(item.artifactId ?? "") ||
          typeof item.name !== "string" || !isProofId(item.digest) || !validTime(item.expiresAt)) {
        fail(file, `artifacts[${index}] is invalid`);
      }
    }
    if (record.supersedes !== null && !isProofId(record.supersedes)) fail(file, "supersedes must be null or a sha256 proof ID");
    if (typeof record.claimLimit !== "string" || record.claimLimit.trim() === "") fail(file, "claimLimit is required");
    if (failures.length === localFailures) records.push({ file, proofId: record.proofId, supersedes: record.supersedes });
  }

  const seen = new Set();
  for (const record of records) {
    if (seen.has(record.proofId)) fail(record.file, `duplicate proofId ${record.proofId}`);
    seen.add(record.proofId);
  }
  for (const record of records) {
    if (record.supersedes && !seen.has(record.supersedes)) fail(record.file, `superseded proof ${record.supersedes} is missing`);
  }
  const recordsByProofId = new Map(records.map((record) => [record.proofId, record]));
  for (const cycle of findSupersedesCycles(records)) {
    const record = recordsByProofId.get(cycle[0]);
    fail(record?.file ?? "ledger", `supersedes cycle detected: ${cycle.join(" -> ")}`);
  }
  if (records.length === 0) fail("ledger", "no evidence records found");
} catch (error) {
  fail("ledger", error.message);
}

if (failures.length) {
  console.error(`Evidence ledger check failed (${failures.length} issue${failures.length === 1 ? "" : "s"}):`);
  for (const failure of failures) console.error(`- ${failure}`);
  process.exitCode = 1;
} else {
  console.log(`Evidence ledger check passed (${records.length} record${records.length === 1 ? "" : "s"}).`);
}
