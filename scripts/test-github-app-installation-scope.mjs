#!/usr/bin/env node

import assert from "node:assert/strict";
import { compareRepositoryScope, listInstallationRepositories } from "./check-github-app-installation-scope.mjs";

assert.deepEqual(compareRepositoryScope(
  ["relgeo/workspace", "relgeo/core"],
  ["relgeo/core", "relgeo/workspace"],
), {
  matches: true,
  expected: ["relgeo/core", "relgeo/workspace"],
  actual: ["relgeo/core", "relgeo/workspace"],
  missing: [],
  unexpected: [],
});

const mismatch = compareRepositoryScope(
  ["relgeo/workspace", "relgeo/core"],
  ["relgeo/workspace", "relgeo/playground"],
);
assert.equal(mismatch.matches, false);
assert.deepEqual(mismatch.missing, ["relgeo/core"]);
assert.deepEqual(mismatch.unexpected, ["relgeo/playground"]);

const calls = [];
const pages = [
  {
    ok: true,
    headers: { get: () => '<https://api.github.com/installation/repositories?per_page=100&page=2>; rel="next"' },
    json: async () => ({ repositories: [{ full_name: "relgeo/workspace" }] }),
  },
  {
    ok: true,
    headers: { get: () => null },
    json: async () => ({ repositories: [{ full_name: "relgeo/core" }] }),
  },
];
const actual = await listInstallationRepositories(async (url, options) => {
  calls.push({ url, options });
  return pages.shift();
}, "test-token");
assert.deepEqual(actual, ["relgeo/workspace", "relgeo/core"]);
assert.equal(calls.length, 2);
assert.equal(calls[0].options.headers.Authorization, "Bearer test-token");
assert.equal(calls[0].options.headers["X-GitHub-Api-Version"], "2026-03-10");
assert.match(calls[0].url, /installation\/repositories\?per_page=100/);

await assert.rejects(() => listInstallationRepositories(async () => ({
  ok: false,
  status: 403,
}), "test-token"), /\(403\)/);
await assert.rejects(() => listInstallationRepositories(async () => ({ ok: true, json: async () => ({}) }), ""), /TOKEN is required/);

console.log("GitHub App installation scope tests passed: exact set match, missing/unexpected repositories, pagination, and API failures.");
