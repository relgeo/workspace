#!/usr/bin/env node

import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const matrixPath = resolve(root, "docs/compatibility-matrix.json");
const jsonOutput = process.argv.includes("--json");
const waitForVisibility = process.argv.includes("--wait");
const recordArgument = process.argv.find((argument) => argument.startsWith("--record="));
const visibilityAttempts = waitForVisibility ? 12 : 1;
const visibilityDelayMs = 30_000;
const results = [];
const failures = [];

function check(condition, message) {
  const status = condition ? "PASS" : "FAIL";
  results.push({ status, message });
  if (!condition) failures.push(message);
}

const matrix = JSON.parse(await readFile(matrixPath, "utf8"));
let packages = matrix.packages;
const expectedSources = new Map();

if (recordArgument) {
  const version = recordArgument.slice("--record=".length);
  if (!/^\d+\.\d+\.\d+$/.test(version)) throw new Error("Invalid release record version.");
  const record = JSON.parse(await readFile(resolve(root, "docs/releases", `${version}.json`), "utf8"));
  const plan = record.packagePlan ?? record.packages?.map((entry) => ({
    ...entry, targetVersion: entry.version,
  }));
  if (record.releaseVersion !== version || !Array.isArray(plan) || !plan.length) {
    throw new Error(`Release ${version} has no valid package list.`);
  }
  packages = plan.map((entry) => {
    const current = matrix.packages.find((pkg) => pkg.path === entry.path && pkg.name === entry.name);
    if (!current || !/^\d+\.\d+\.\d+$/.test(entry.targetVersion ?? "")) {
      throw new Error(`Invalid package in release ${version}: ${entry.path}.`);
    }
    const source = record.sourceChanges?.find((change) => change.path === entry.path);
    if (entry.fromVersion ? entry.targetVersion !== entry.fromVersion : Boolean(source)) {
      const revision = source?.revision;
      if (!/^[0-9a-f]{40}$/i.test(revision ?? "")) {
        throw new Error(`Release ${version} has no full source revision for ${entry.name}.`);
      }
      expectedSources.set(entry.name, revision.toLowerCase());
    }
    return { name: entry.name, version: entry.targetVersion };
  });
}

for (const entry of packages) {
  const specifier = `${entry.name}@${entry.version}`;
  const expectedSource = expectedSources.get(entry.name);
  let matched = false;
  let lastStatus = null;

  for (let attempt = 1; attempt <= visibilityAttempts; attempt += 1) {
    const fields = expectedSource ? ["version", "gitHead"] : ["version"];
    const result = spawnSync("npm", ["view", specifier, ...fields, "--json"], {
      cwd: root,
      encoding: "utf8",
      env: process.env,
    });
    lastStatus = result.status;
    let publishedVersion = null;
    try {
      publishedVersion = JSON.parse(result.stdout);
    } catch {
      publishedVersion = null;
    }

    const version = expectedSource ? publishedVersion?.version : publishedVersion;
    if (result.status === 0 && version === entry.version) {
      matched = true;
      check(true, `${specifier}: registry version is ${entry.version}${attempt > 1 ? ` (visible on attempt ${attempt}/${visibilityAttempts})` : ""}`);
      if (expectedSource) {
        check(
          typeof publishedVersion.gitHead === "string" && publishedVersion.gitHead.toLowerCase() === expectedSource,
          `${specifier}: registry gitHead matches source ${expectedSource}`,
        );
      }
      break;
    }

    if (attempt < visibilityAttempts) {
      console.log(`[WAIT] ${specifier}: not visible yet (attempt ${attempt}/${visibilityAttempts}); retrying in ${visibilityDelayMs / 1000}s.`);
      await new Promise((resolveDelay) => setTimeout(resolveDelay, visibilityDelayMs));
    }
  }

  if (!matched) {
    const retryDetail = waitForVisibility
      ? ` after ${visibilityAttempts} attempts over about ${Math.round(((visibilityAttempts - 1) * visibilityDelayMs) / 60_000)} minutes`
      : "";
    check(false, `${specifier}: registry version is not visible${retryDetail}${lastStatus === 0 ? "" : ` (npm exited with ${lastStatus})`}`);
  }
}

const summary = {
  matrix: matrixPath.slice(root.length + 1),
  compatibilityLine: matrix.compatibilityLine,
  packageCount: packages.length,
  releaseRecord: recordArgument?.slice("--record=".length) ?? null,
  waitForVisibility,
  visibilityAttempts,
  passed: results.filter(({ status }) => status === "PASS").length,
  failed: failures.length,
  failures,
};

if (jsonOutput) {
  console.log(JSON.stringify(summary, null, 2));
} else {
  console.log(`RelGeo published package verification (${matrix.compatibilityLine})`);
  for (const result of results) console.log(`[${result.status}] ${result.message}`);
  console.log(`summary: ${summary.passed} passed, ${summary.failed} failed`);
}

process.exitCode = failures.length > 0 ? 1 : 0;
