#!/usr/bin/env node

import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const records = fs.readdirSync(path.join(root, "docs/releases"))
  .filter((name) => /^\d+\.\d+\.\d+\.json$/.test(name))
  .sort((a, b) => a.localeCompare(b, "en", { numeric: true }));
if (records.length === 0) throw new Error("No release records found.");
let failed = 0;
for (const record of records) {
  const version = record.slice(0, -5);
  const result = spawnSync(process.execPath, ["scripts/check-release-record.mjs", version, "--json"], {
    cwd: root, encoding: "utf8",
  });
  if (result.status !== 0) {
    failed += 1;
    console.error(`[FAIL] ${version}: ${result.stdout || result.stderr || result.error?.message}`);
  } else {
    const report = JSON.parse(result.stdout);
    console.log(`[PASS] ${version}: ${report.passed} checks`);
  }
}
console.log(`Release records: ${records.length - failed} passed, ${failed} failed.`);
process.exitCode = failed ? 1 : 0;
