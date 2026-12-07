import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve(new URL("..", import.meta.url).pathname);
const manifestPath = resolve(root, "docs/evidence/plan-17-scope-freeze-2026-12-05.json");
const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
const env = { ...process.env, LC_ALL: "C", LANG: "C" };
const approvedFollowUpHashes = Object.assign(
  {},
  ...(manifest.scopeAmendments ?? []).map((amendment) => amendment.approvedPaths ?? {}),
);

function git(args) {
  return execFileSync("git", args, { cwd: root, env, encoding: "utf8" }).trimEnd();
}

function gitQuiet(args) {
  try {
    execFileSync("git", args, { cwd: root, env, stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
}

function fail(message) {
  console.error(`Plan 17 scope-freeze guard failed: ${message}`);
  process.exitCode = 1;
}

function assertEqual(actual, expected, label) {
  if (actual !== expected) fail(`${label}: expected ${expected}, got ${actual || "<empty>"}`);
}

function pathAllowed(path) {
  return manifest.allowlist.exactPaths.includes(path) ||
    Object.hasOwn(approvedFollowUpHashes, path) ||
    manifest.allowlist.surfacePrefixes.some((prefix) =>
      path === prefix ||
      path.startsWith(prefix) ||
      prefix.startsWith(`${path}/`),
    );
}

function pathForbidden(path) {
  return !Object.hasOwn(approvedFollowUpHashes, path) && (
    manifest.forbiddenPaths.exactPaths.includes(path) ||
    manifest.forbiddenPaths.segments.some((segment) => path.includes(segment))
  );
}

if (!/^[0-9a-f]{40}$/.test(manifest.baseline.rootHead ?? "")) {
  fail("baseline.rootHead must be a full commit SHA");
} else if (!gitQuiet(["merge-base", "--is-ancestor", manifest.baseline.rootHead, "HEAD"])) {
  fail(`baseline root commit ${manifest.baseline.rootHead} is not an ancestor of HEAD`);
}

for (const [path, expected] of Object.entries(manifest.forbiddenPaths.protectedHashes)) {
  let actual;
  try {
    actual = git(["hash-object", path]);
  } catch {
    fail(`${path}: file is missing`);
    continue;
  }
  assertEqual(actual, approvedFollowUpHashes[path] ?? expected, `${path} protected hash`);
}

for (const [path, expected] of Object.entries(approvedFollowUpHashes)) {
  let actual;
  try {
    actual = git(["hash-object", path]);
  } catch {
    fail(`${path}: owner-authorized follow-up path is missing`);
    continue;
  }
  assertEqual(actual, expected, `${path} owner-authorized follow-up hash`);
}

const statusLines = git(["status", "--porcelain=v1"]).split("\n").filter(Boolean);
const allowedPreExisting = new Set([
  "?? docs/decisions/12-editor-visualization-display-policy.md",
  "?? docs/plans/17-editor-visualization-and-display-controls.md"
]);
for (const line of statusLines) {
  const path = line.slice(3);
  if (allowedPreExisting.has(line)) continue;
  if (pathForbidden(path)) {
    fail(`forbidden changed path ${path}`);
  } else if (!pathAllowed(path)) {
    fail(`changed path is outside the Plan 17 allowlist: ${path}`);
  }
}

for (const path of [
  "docs/plans/15-end-to-end-workflow-automation.md",
  "docs/plans/16-global-scene-scale.md"
]) {
  if (!gitQuiet(["diff", "--quiet", "--", path]) || !gitQuiet(["diff", "--cached", "--quiet", "--", path])) {
    fail(`${path}: tracked diff detected`);
  }
}

if (process.exitCode) process.exit();
console.log("Plan 17 scope-freeze guard passed: original source baseline, owner-authorized follow-up hashes, protected paths, allowlist, and scene.scale boundary are intact.");
