#!/usr/bin/env node

import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const baseline = JSON.parse(fs.readFileSync(path.join(root, "docs", "integration-baseline.json"), "utf8"));
const syncWorkflow = fs.readFileSync(
  path.join(root, ".github", "workflows", "sync-validated-submodule-after-ci.yml"),
  "utf8",
);
const policy = fs.readFileSync(path.join(root, "scripts", "child-ci-sync-policy.cjs"), "utf8");

assert.match(syncWorkflow, /repository_dispatch:\s*\n\s*types: \[submodule_ci_succeeded, flutter_ci_succeeded\]/);
assert.match(syncWorkflow, /workflow_dispatch:\s*\n\s*inputs:/);
assert.match(syncWorkflow, /concurrency:[\s\S]*?sync-submodule-\$\{\{[\s\S]*?cancel-in-progress: false/,
  "root synchronization must not cancel the active per-child sync; stale events are rejected after checkout");
assert.match(syncWorkflow, /retry_transient_git_fetch\(\)/,
  "root synchronization must use a bounded retry wrapper for Git fetches");
const retryWrapperStart = syncWorkflow.indexOf("retry_transient_git_fetch() {");
const retryWrapperEnd = syncWorkflow.indexOf("\n          }\n\n          test -z", retryWrapperStart);
const retryWrapper = syncWorkflow.slice(retryWrapperStart, retryWrapperEnd);
assert.ok(retryWrapper.includes("local max_attempts=2"),
  "provider fetch retry must have a fixed two-attempt budget");
assert.ok(retryWrapper.includes("retrying once after 10 seconds"),
  "provider fetch retry must use a bounded delay and at most one retry");
assert.ok(retryWrapper.includes("! grep -Eiq") && retryWrapper.includes("returned error: (429|500|502|503|504)"),
  "provider fetch retry must be limited to classified transient network errors");
assert.match(syncWorkflow, /permission-actions: read/);
assert.match(syncWorkflow, /permission-contents: write/);
assert.match(syncWorkflow, /permission-pull-requests: write/);
assert.match(syncWorkflow, /RELGeo_AUTOMATION_APP_ID/);
assert.match(syncWorkflow, /RELGeo_AUTOMATION_PRIVATE_KEY/);
assert.match(syncWorkflow, /child-ci-sync-policy\.cjs/);
assert.match(syncWorkflow, /PAYLOAD_BRANCH/);
const checkoutIndex = syncWorkflow.indexOf("uses: actions/checkout@v7");
const firstPolicyRequireIndex = syncWorkflow.indexOf("require('./scripts/child-ci-sync-policy.cjs')");
assert.notEqual(checkoutIndex, -1, "sync workflow must checkout before using the shared policy");
assert.notEqual(firstPolicyRequireIndex, -1, "sync workflow must load the shared policy");
assert.ok(checkoutIndex < firstPolicyRequireIndex, "shared policy must be available before github-script loads it");
assert.match(policy, /validateDispatchMetadata/);
assert.match(policy, /validateWorkflowRun/);
assert.match(policy, /validateSynchronizationCandidate/);
assert.match(policy, /validateProvenance/);
assert.match(policy, /run\?\.head_sha !== expectedSha/);
assert.match(policy, /run\?\.conclusion !== 'success'/);
assert.match(policy, /run\?\.status !== 'completed'/);
assert.match(policy, /run\?\.event !== 'push' \|\| run\?\.head_branch !== 'main'/);
assert.match(policy, /split\('@', 1\)\[0\]/);
assert.match(policy, /run\?\.head_repository\?\.full_name/);
assert.match(syncWorkflow, /git -C "\$SUBMODULE_PATH" fetch --no-tags origin "\$SUBMODULE_SHA"/);
assert.match(syncWorkflow, /git -C "\$SUBMODULE_PATH" checkout --detach "\$SUBMODULE_SHA"/);
assert.match(syncWorkflow, /git -C "\$SUBMODULE_PATH" status --porcelain/);
assert.match(syncWorkflow, /git ls-tree HEAD "\$SUBMODULE_PATH" \| awk '\{print \$3\}'/);
assert.match(syncWorkflow, /git add "\$SUBMODULE_PATH"/);
assert.match(syncWorkflow, /changed=false/);
assert.match(syncWorkflow, /node scripts\/verify-baseline\.mjs --write/);
assert.match(syncWorkflow, /pnpm run verify:baseline:strict/);
assert.match(syncWorkflow, /pnpm run compatibility:check/);
assert.match(syncWorkflow, /pnpm run baseline:sync:check/);
assert.match(syncWorkflow, /validated-submodule-ci-provenance-v1/);
assert.match(syncWorkflow, /source: \{/);
assert.match(syncWorkflow, /runId: process\.env\.SOURCE_RUN_ID/);
assert.match(syncWorkflow, /runUrl: process\.env\.SOURCE_RUN_URL/);
assert.match(syncWorkflow, /childRevision: child\?\.revision/);
assert.match(syncWorkflow, /gitlinkRevision/);
assert.match(syncWorkflow, /execFileSync\('git', \['ls-files', '-s'/);
assert.match(syncWorkflow, /actions\/upload-artifact@v6/);
assert.match(syncWorkflow, /peter-evans\/create-pull-request@v7/);
assert.match(syncWorkflow, /persist-credentials: false/);

const childWorkflows = [
  ["flutter", "flutter/.github/workflows/flutter-ci.yml"],
  ["playground", "playground/.github/workflows/playground-ci.yml"],
  ["mcp", "mcp/.github/workflows/mcp-ci.yml"],
];
for (const [submodule, relativePath] of childWorkflows) {
  const workflow = fs.readFileSync(path.join(root, relativePath), "utf8");
  assert.match(workflow, /permissions:\s*\n\s*contents: read/);
  assert.match(workflow, /concurrency:[\s\S]*?cancel-in-progress: true/);
  assert.doesNotMatch(workflow, /notify-workspace:/);
  const notifier = fs.readFileSync(
    path.join(root, submodule, ".github", "workflows", "notify-workspace.yml"),
    "utf8",
  );
  assert.match(notifier, /workflow_run:/);
  assert.match(notifier, /types: \[completed\]/);
  assert.match(notifier, /workflow_run\.conclusion == 'success'/);
  assert.match(notifier, /workflow_run\.event == 'push'/);
  assert.match(notifier, /event_type: 'submodule_ci_succeeded'/);
  assert.match(notifier, new RegExp(`submodule: '${submodule}'`));
  assert.match(notifier, new RegExp(`repository: 'relgeo/${submodule}'`));
  assert.match(notifier, new RegExp(`path: '${submodule}'`));
  assert.match(notifier, /sha: run\.head_sha/);
  assert.match(notifier, /run_id: String\(run\.id\)/);
  assert.match(notifier, /RELGeo_AUTOMATION_PRIVATE_KEY/);
}

const flutterWorkflow = fs.readFileSync(
  path.join(root, "flutter", ".github", "workflows", "flutter-ci.yml"),
  "utf8",
);
const mcpBaselineRevision = baseline.submodules.find((entry) => entry.path === "mcp")?.revision;
assert.match(flutterWorkflow, /repository: relgeo\/workspace[\s\S]*?ref: main/);
assert.match(flutterWorkflow, /repository: relgeo\/mcp[\s\S]*?ref: \$\{\{ steps\.mcp\.outputs\.revision \}\}/);
assert.doesNotMatch(flutterWorkflow, new RegExp(mcpBaselineRevision));

const verifier = fs.readFileSync(path.join(root, "scripts", "verify-baseline.mjs"), "utf8");
assert.match(verifier, /function buildManifest/);
assert.match(verifier, /if \(writeManifest\)/);
assert.match(verifier, /rootRevision/);
assert.match(verifier, /submodules/);

console.log("Child-CI synchronization contract tests passed: allowlist, exact run validation, concurrency, gitlink staging, baseline regeneration, PR flow, and child dispatch metadata.");
