#!/usr/bin/env node

import { execFileSync } from "node:child_process";
import path from "node:path";

function git(cwd, ...args) {
  return execFileSync("git", args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
}

try {
  if (process.argv.length !== 3 || process.argv[2] !== "--apply-temporary") {
    throw new Error("Usage: prepare-coordinated-pr-graph.mjs --apply-temporary");
  }
  const repository = process.env.GITHUB_REPOSITORY ?? "";
  const revision = process.env.CANDIDATE_SHA ?? "";
  const match = /^relgeo\/([a-zA-Z0-9][a-zA-Z0-9.-]*)$/.exec(repository);
  if (!match || !/^[a-f0-9]{40}$/.test(revision)) {
    throw new Error("A RelGeo repository and full candidate SHA are required.");
  }
  const root = git(process.cwd(), "rev-parse", "--show-toplevel");
  const child = match[1];
  const registeredPath = git(root, "config", "-f", ".gitmodules", "--get", `submodule.${child}.path`);
  const registeredUrl = git(root, "config", "-f", ".gitmodules", "--get", `submodule.${child}.url`);
  if (registeredPath !== child || ![ `https://github.com/relgeo/${child}.git`, `git@github.com:relgeo/${child}.git` ].includes(registeredUrl)) {
    throw new Error("Candidate repository does not match the registered submodule.");
  }
  const entry = git(root, "ls-tree", "HEAD", "--", child);
  if (!entry.startsWith("160000 commit ")) throw new Error("Candidate path is not a gitlink.");
  const checkout = path.join(root, child);
  if (git(checkout, "status", "--porcelain")) throw new Error("Candidate checkout is dirty.");
  if (git(checkout, "rev-parse", "HEAD") !== revision) {
    git(checkout, "fetch", "--no-tags", "origin", revision);
    git(checkout, "checkout", "--detach", revision);
  }
  if (git(checkout, "rev-parse", "HEAD") !== revision) throw new Error("Candidate checkout did not match the requested SHA.");
  console.log(`[PASS] ${repository} coordinated at ${revision}`);
} catch (error) {
  console.error(`[FAIL] coordinated graph: ${error.message}`);
  process.exitCode = 1;
}
