#!/usr/bin/env node

import { execFileSync } from "node:child_process";

const base = process.env.BASE_REVISION ?? "";
const head = process.env.HEAD_REVISION ?? "";

if (!/^[a-f0-9]{40}$/.test(base) || !/^[a-f0-9]{40}$/.test(head)) {
  console.error("Evidence ledger immutability check requires full BASE_REVISION and HEAD_REVISION values.");
  process.exit(1);
}

let changes;
try {
  changes = execFileSync("git", [
    "diff",
    "--name-status",
    "--find-renames",
    `${base}...${head}`,
    "--",
    "docs/evidence/ledger",
  ], { encoding: "utf8" }).trim();
} catch (error) {
  console.error(`Cannot compare ledger revisions: ${error.message}`);
  process.exit(1);
}

const violations = [];
for (const line of changes ? changes.split("\n") : []) {
  const [status, ...paths] = line.split("\t");
  const jsonPaths = paths.filter((path) => path.endsWith(".json"));
  if (status?.startsWith("A")) continue;
  if (jsonPaths.length) violations.push(`${status} ${jsonPaths.join(" -> ")}`);
}

if (violations.length) {
  console.error("Evidence ledger JSON files are immutable after creation. Add a new record with a valid supersedes reference instead:");
  for (const violation of violations) console.error(`- ${violation}`);
  process.exit(1);
}

console.log("Evidence ledger immutability check passed (existing JSON files were not changed or removed).");
