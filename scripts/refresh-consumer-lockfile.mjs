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
const manifest = JSON.parse(packageBefore);
if (Object.keys(manifest.pnpm?.overrides ?? {}).length > 0 || /^overrides:\s*$/m.test(lockfileBefore)) {
  throw new Error("Automatic lockfile refresh expects the consumer to have no existing pnpm overrides.");
}
const packageArgs = targets.map((target) => `${target.name}@${target.version}`);

manifest.pnpm = {
  ...(manifest.pnpm ?? {}),
  overrides: Object.fromEntries(targets.map(({ name, version }) => [name, version])),
};
try {
  writeFileSync("package.json", `${JSON.stringify(manifest, null, 2)}\n`);
  run("pnpm", ["install", "--lockfile-only"]);
} finally {
  writeFileSync("package.json", packageBefore);
}

if (readFileSync("package.json", "utf8") !== packageBefore) {
  throw new Error("Consumer dependency ranges changed; only pnpm-lock.yaml may be refreshed automatically.");
}
let lockfileAfter = readFileSync(lockfile, "utf8");
const lockfileLines = lockfileAfter.split("\n");
const overridesSection = lockfileLines.indexOf("overrides:");
if (overridesSection >= 0) {
  let sectionEnd = overridesSection + 1;
  while (sectionEnd < lockfileLines.length && (lockfileLines[sectionEnd] === "" || /^\s/.test(lockfileLines[sectionEnd]))) {
    sectionEnd += 1;
  }
  lockfileLines.splice(overridesSection, sectionEnd - overridesSection);
  lockfileAfter = lockfileLines.join("\n");
}

for (const target of targets) {
  const entryPattern = new RegExp(`^( {6}'${target.name}':\\n {8}specifier: )([^\\n]+)`, "m");
  const originalEntry = lockfileBefore.match(entryPattern);
  const updatedEntry = lockfileAfter.match(entryPattern);
  if (originalEntry && updatedEntry) {
    lockfileAfter = lockfileAfter.replace(entryPattern, `$1${originalEntry[2]}`);
  }
}
writeFileSync(lockfile, lockfileAfter);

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
