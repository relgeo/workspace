#!/usr/bin/env node

import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const matrixPath = resolve(root, "docs/compatibility-matrix.json");
const jsonOutput = process.argv.includes("--json");
const waitForVisibility = process.argv.includes("--wait");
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

for (const entry of matrix.packages) {
  const specifier = `${entry.name}@${entry.version}`;
  let matched = false;
  let lastStatus = null;

  for (let attempt = 1; attempt <= visibilityAttempts; attempt += 1) {
    const result = spawnSync("npm", ["view", specifier, "version", "--json"], {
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

    if (result.status === 0 && publishedVersion === entry.version) {
      matched = true;
      check(true, `${specifier}: registry version is ${entry.version}${attempt > 1 ? ` (visible on attempt ${attempt}/${visibilityAttempts})` : ""}`);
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
  packageCount: matrix.packages.length,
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
