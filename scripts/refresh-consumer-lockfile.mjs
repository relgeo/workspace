#!/usr/bin/env node

import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import process from "node:process";

function run(command, args, options = {}) {
  execFileSync(command, args, { stdio: "inherit", ...options });
}

const targets = JSON.parse(process.env.RELGEO_REFRESH_PACKAGES_JSON || "[]");
if (!Array.isArray(targets) || targets.length === 0 || targets.some((target) =>
  typeof target.name !== "string" || typeof target.version !== "string" ||
  !/^@relgeo\/[a-z0-9-]+$/.test(target.name) || !/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/.test(target.version))) {
  throw new Error("RELGEO_REFRESH_PACKAGES_JSON must contain package names and exact accepted versions.");
}

const packageBefore = readFileSync("package.json", "utf8");
const lockfile = "pnpm-lock.yaml";
const lockfileBefore = readFileSync(lockfile, "utf8");
const packageArgs = targets.map((target) => `${target.name}@${target.version}`);

run("pnpm", ["update", "--no-save", ...packageArgs]);

if (readFileSync("package.json", "utf8") !== packageBefore) {
  throw new Error("Consumer dependency ranges changed; only pnpm-lock.yaml may be refreshed automatically.");
}
const lockfileAfter = readFileSync(lockfile, "utf8");
if (lockfileAfter === lockfileBefore) {
  writeFileSync(process.env.GITHUB_OUTPUT, "lockfile_changed=false\n", { flag: "a" });
  process.stdout.write("No lockfile change is needed for the accepted package versions.\n");
  process.exit(0);
}

for (const target of targets) {
  if (!lockfileAfter.includes(`${target.name}@${target.version}`)) {
    throw new Error(`Updated lockfile does not record accepted version ${target.name}@${target.version}.`);
  }
}

run("pnpm", ["install", "--frozen-lockfile"]);
const changedFiles = execFileSync("git", ["diff", "--name-only"], { encoding: "utf8" })
  .split(/\r?\n/).filter(Boolean);
if (changedFiles.some((file) => file !== lockfile)) {
  throw new Error(`Unexpected consumer files changed: ${changedFiles.filter((file) => file !== lockfile).join(", ")}`);
}
writeFileSync(process.env.GITHUB_OUTPUT, "lockfile_changed=true\n", { flag: "a" });
process.stdout.write(`Updated lockfile for ${packageArgs.join(", " )}.\n`);
