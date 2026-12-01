#!/usr/bin/env node

import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const matrix = readJson("docs/compatibility-matrix.json");
const baseline = readJson("docs/integration-baseline.json");
const graph = readJson("docs/repository-dependency-graph.json");
const rootRevision = git(["rev-parse", "HEAD"]);
const selectedRecord = await selectReleaseRecord();
const record = selectedRecord ? readJson(selectedRecord) : null;
const preview = process.env.ALLOW_PREVIEW === "true";

function readJson(relativePath) {
  return JSON.parse(readFileSync(path.join(root, relativePath), "utf8"));
}

function git(args) {
  return execFileSync("git", args, { cwd: root, encoding: "utf8" }).trim();
}

async function selectReleaseRecord() {
  const explicit = process.env.RELEASE_RECORD?.trim();
  if (explicit) {
    return explicit.startsWith("docs/releases/") ? explicit : `docs/releases/${explicit}.json`;
  }
  const base = process.env.BASE_REVISION?.trim();
  const head = process.env.HEAD_REVISION?.trim() || "HEAD";
  if (base && /^[0-9a-f]{40}$/i.test(base)) {
    try {
      git(["cat-file", "-e", `${base}^{commit}`]);
    } catch {
      try { git(["fetch", "--no-tags", "--depth=1", "origin", base]); } catch { return null; }
    }
    try {
      const changed = git(["diff", "--name-only", base, head])
        .split("\n")
        .filter((file) => /^docs\/releases\/[^/]+\.json$/.test(file));
      if (changed.length > 0) return changed.sort().at(-1);
    } catch { return null; }
  }
  const records = readdirSync(path.join(root, "docs/releases"))
    .filter((file) => /^\d+\.\d+\.\d+\.json$/.test(file))
    .map((file) => `docs/releases/${file}`);
  const completed = records
    .map((file) => ({ file, record: readJson(file) }))
    .filter(({ record: candidate }) => candidate.status === "completed")
    .sort((a, b) => a.record.recordedAt.localeCompare(b.record.recordedAt) || a.file.localeCompare(b.file));
  return completed.at(-1)?.file ?? records.sort().at(-1) ?? null;
}

function writeOutput(report) {
  const outputFile = process.env.GITHUB_OUTPUT;
  if (outputFile) {
    const compact = JSON.stringify(report.targets);
    writeFileSync(outputFile, `targets=${compact}\n`, { flag: "a" });
    writeFileSync(outputFile, `matrix=${JSON.stringify({ include: report.targets.map((target) => ({ target })) })}\n`, { flag: "a" });
    writeFileSync(outputFile, `state=${report.state}\n`, { flag: "a" });
    writeFileSync(outputFile, `root_revision=${report.rootRevision || ""}\n`, { flag: "a" });
    writeFileSync(outputFile, `release_version=${report.releaseVersion || ""}\n`, { flag: "a" });
    writeFileSync(outputFile, `release_record=${report.releaseRecord || ""}\n`, { flag: "a" });
  }
  const pathArgument = process.argv.find((argument) => argument.startsWith("--output="));
  if (pathArgument) {
    const outputPath = path.resolve(root, pathArgument.slice("--output=".length));
    mkdirSync(path.dirname(outputPath), { recursive: true });
    writeFileSync(outputPath, `${JSON.stringify(report, null, 2)}\n`);
  }
  process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
}

function fail(message) {
  process.stderr.write(`${message}\n`);
  process.exit(1);
}

if (!record || !selectedRecord) {
  writeOutput({ schemaVersion: 1, contract: "relgeo-consumer-lockfile-refresh-plan-v1", state: "no_release_record", rootRevision, targets: [], skipped: [] });
  process.exit(0);
}

if (record.status === "partial" && !preview) {
  writeOutput({
    schemaVersion: 1,
    contract: "relgeo-consumer-lockfile-refresh-plan-v1",
    state: "deferred",
    reason: `Release record ${record.releaseVersion} is partial; resolve its recorded recovery plan before refreshing consumers.`,
    rootRevision,
    releaseRecord: selectedRecord,
    releaseVersion: record.releaseVersion,
    targets: [],
    skipped: [],
  });
  process.exit(0);
}

const oldPackageEntries = record.baseMatrixSnapshot?.packages ?? record.packagePlan?.map((entry) => ({
  path: entry.path,
  name: entry.name,
  version: entry.fromVersion,
})) ?? [];
const oldPackages = new Map(oldPackageEntries.map((entry) => [entry.name, entry]));
const currentPackages = new Map(matrix.packages.map((entry) => [entry.name, entry]));
const snapshotPackages = new Map((record.matrixSnapshot?.packages ?? record.packagePlan ?? []).map((entry) => [entry.name, entry]));
if (!preview && record.status === "completed") {
  if (!record.matrixSnapshot?.packages || oldPackages.size === 0) {
    fail(`Completed release ${record.releaseVersion} must retain matrixSnapshot.packages and its prior package versions.`);
  }
  for (const [name, current] of currentPackages) {
    const snapshot = snapshotPackages.get(name);
    if (!snapshot || snapshot.version !== current.version) {
      fail(`Release ${record.releaseVersion} snapshot is stale for ${name}: current matrix=${current.version}, release snapshot=${snapshot?.version ?? "missing"}.`);
    }
  }
}

const changedPackages = [];
for (const [name, snapshot] of snapshotPackages) {
  const previous = oldPackages.get(name);
  const accepted = currentPackages.get(name);
  const targetVersion = snapshot.version ?? snapshot.targetVersion;
  if (!previous || !accepted || targetVersion === previous.version) continue;
  if (accepted.version !== targetVersion) fail(`${name} release target ${targetVersion} is not the currently accepted matrix version ${accepted.version}.`);
  if (!/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/.test(targetVersion)) fail(`${name} has invalid release version ${targetVersion}.`);
  changedPackages.push({ name, path: accepted.path, version: targetVersion });
}

if (!preview) {
  const unpublishedPackages = [];
  for (const pkg of changedPackages) {
    const result = spawnSync("npm", ["view", `${pkg.name}@${pkg.version}`, "version", "--json"], { cwd: root, encoding: "utf8", timeout: 30_000 });
    let publishedVersion = null;
    try { publishedVersion = JSON.parse(result.stdout); } catch { /* registry returned no JSON */ }
    if (result.status !== 0 || publishedVersion !== pkg.version) {
      unpublishedPackages.push(`${pkg.name}@${pkg.version}`);
    }
  }
  if (unpublishedPackages.length > 0) {
    const message = `Refusing downstream refresh until registry verification passes for: ${unpublishedPackages.join(", ")}.`;
    if (record.status === "planned") {
      writeOutput({
        schemaVersion: 1,
        contract: "relgeo-consumer-lockfile-refresh-plan-v1",
        state: "deferred",
        reason: message,
        rootRevision,
        releaseRecord: selectedRecord,
        releaseVersion: record.releaseVersion,
        releaseStatus: record.status,
        targets: [],
        skipped: [],
      });
      process.exit(0);
    }
    fail(message);
  }
}

const baselineByPath = new Map(baseline.submodules.map((entry) => [entry.path, entry]));
const consumersByPackage = new Map();
const lockfileConsumersSkipped = new Map();

for (const pkg of changedPackages) {
  const source = graph.nodes.find((node) => node.path === pkg.path);
  if (!source) fail(`Release package ${pkg.name} (${pkg.path}) is missing from repository dependency graph.`);
  const reached = new Set([source.id]);
  const queue = [source.id];
  while (queue.length > 0) {
    const from = queue.shift();
    for (const edge of graph.edges) {
      if (edge.from !== from || !edge.type.startsWith("npm-") || !edge.manifest) continue;
      if (reached.has(edge.to)) continue;
      reached.add(edge.to);
      queue.push(edge.to);
    }
  }
  for (const id of reached) {
    if (id === source.id) continue;
    const consumer = graph.nodes.find((node) => node.id === id);
    if (!consumer || consumer.id === "workspace") continue;
    const lockfile = path.join(root, consumer.path, "pnpm-lock.yaml");
    if (!existsSync(lockfile)) {
      lockfileConsumersSkipped.set(consumer.id, { repository: consumer.repository, reason: "no pnpm-lock.yaml in accepted checkout" });
      continue;
    }
    const entry = baselineByPath.get(consumer.path);
    const gitlink = git(["ls-tree", "HEAD", consumer.path]).split(/\s+/)[2];
    if (!entry || gitlink !== entry.revision) {
      fail(`Accepted baseline drift for ${consumer.path}: baseline=${entry?.revision ?? "missing"}, gitlink=${gitlink ?? "missing"}.`);
    }
    const target = consumersByPackage.get(consumer.id) ?? {
      id: consumer.id,
      path: consumer.path,
      repository: consumer.repository,
      acceptedRevision: entry.revision,
      packages: new Map(),
    };
    target.packages.set(pkg.name, { name: pkg.name, version: pkg.version });
    consumersByPackage.set(consumer.id, target);
  }
}

const targets = [...consumersByPackage.values()].map((target) => {
  const packages = [...target.packages.values()].sort((a, b) => a.name.localeCompare(b.name));
  const key = createHash("sha256").update(JSON.stringify({
    releaseVersion: record.releaseVersion,
    repository: target.repository,
    packages,
  })).digest("hex").slice(0, 20);
  return {
    ...target,
    repositoryName: target.repository.split("/").at(-1),
    packages,
    packageArgs: packages.map((pkg) => `${pkg.name}@${pkg.version}`),
    idempotencyKey: key,
    branch: `automation/lockfile-refresh-${key}`,
  };
}).sort((a, b) => a.repository.localeCompare(b.repository));

const report = {
  schemaVersion: 1,
  contract: "relgeo-consumer-lockfile-refresh-plan-v1",
  state: preview ? "preview" : targets.length > 0 ? "ready" : "no_lockfile_changes",
  rootRevision,
  releaseRecord: selectedRecord,
  releaseVersion: record.releaseVersion,
  releaseStatus: record.status,
  changedPackages,
  targets,
  skipped: [...lockfileConsumersSkipped.entries()].map(([id, value]) => ({ id, ...value })).sort((a, b) => a.id.localeCompare(b.id)),
};
writeOutput(report);
