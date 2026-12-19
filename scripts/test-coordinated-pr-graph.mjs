#!/usr/bin/env node

import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const script = fileURLToPath(new URL("./prepare-coordinated-pr-graph.mjs", import.meta.url));
const temporary = fs.mkdtempSync(path.join(os.tmpdir(), "relgeo-coordinated-graph-"));
const source = path.join(temporary, "source");
const root = path.join(temporary, "workspace");
function git(cwd, ...args) {
  return execFileSync("git", args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
}
function run(repository, sha) {
  return spawnSync(process.execPath, [script, "--apply-temporary"], {
    cwd: root, encoding: "utf8", env: { ...process.env, GITHUB_REPOSITORY: repository, CANDIDATE_SHA: sha },
  });
}
try {
  fs.mkdirSync(source);
  fs.mkdirSync(root);
  for (const directory of [source, root]) {
    git(directory, "init", "-q", "-b", "main");
    git(directory, "config", "user.name", "Graph Test");
    git(directory, "config", "user.email", "graph-test@example.invalid");
  }
  fs.writeFileSync(path.join(source, "file"), "first");
  git(source, "add", ".");
  git(source, "commit", "-qm", "first");
  const first = git(source, "rev-parse", "HEAD");
  git(root, "clone", "-q", source, "demo");
  fs.writeFileSync(path.join(root, ".gitmodules"), '[submodule "demo"]\n\tpath = demo\n\turl = https://github.com/relgeo/demo.git\n');
  git(root, "add", ".gitmodules");
  git(root, "update-index", "--add", "--cacheinfo", `160000,${first},demo`);
  git(root, "commit", "-qm", "workspace");
  assert.equal(run("relgeo/demo", first).status, 0);
  assert.notEqual(run("other/demo", first).status, 0);
  assert.notEqual(run("relgeo/demo", "invalid").status, 0);
  fs.writeFileSync(path.join(source, "file"), "second");
  git(source, "commit", "-qam", "second");
  const second = git(source, "rev-parse", "HEAD");
  assert.equal(run("relgeo/demo", second).status, 0);
  assert.equal(git(path.join(root, "demo"), "rev-parse", "HEAD"), second);
  fs.writeFileSync(path.join(root, "demo", "file"), "dirty");
  assert.notEqual(run("relgeo/demo", first).status, 0);
  console.log("Coordinated PR graph tests passed.");
} finally {
  fs.rmSync(temporary, { recursive: true, force: true });
}
