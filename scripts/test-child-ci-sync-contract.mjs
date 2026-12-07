#!/usr/bin/env node

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(import.meta.url);
const baseline = JSON.parse(fs.readFileSync(path.join(root, "docs", "integration-baseline.json"), "utf8"));
const syncWorkflow = fs.readFileSync(
  path.join(root, ".github", "workflows", "sync-validated-submodule-after-ci.yml"),
  "utf8",
);
const policy = fs.readFileSync(path.join(root, "scripts", "child-ci-sync-policy.cjs"), "utf8");
const {
  retryTransientGitHubRequest,
  parseSynchronizationPullRequestBranch,
  isManagedSynchronizationPullRequest,
  isAcceptedSynchronizationCandidate,
} = require(path.join(root, "scripts", "child-ci-sync-policy.cjs"));
const integrationWorkflow = fs.readFileSync(
  path.join(root, ".github", "workflows", "integration.yml"),
  "utf8",
);

assert.deepEqual(
  parseSynchronizationPullRequestBranch(`automation/submodule-ci-playground-${"a".repeat(40)}`),
  { submodule: "playground", repository: "playground", path: "playground", candidateSha: "a".repeat(40) },
);
assert.equal(parseSynchronizationPullRequestBranch("automation/submodule-ci-playground-not-a-sha"), null);
const playgroundSync = parseSynchronizationPullRequestBranch(`automation/submodule-ci-playground-${"a".repeat(40)}`);
assert.equal(isManagedSynchronizationPullRequest({
  pullRequest: {
    user: { type: "Bot" },
    base: { ref: "main" },
    head: { repo: { full_name: "relgeo/workspace" } },
    title: `chore: sync validated playground ${"a".repeat(40)}`,
  },
  sync: playgroundSync,
  changedPaths: ["playground", "docs/integration-baseline.json"],
}), true);
assert.equal(isManagedSynchronizationPullRequest({
  pullRequest: {
    user: { type: "User" },
    base: { ref: "main" },
    head: { repo: { full_name: "relgeo/workspace" } },
    title: `chore: sync validated playground ${"a".repeat(40)}`,
  },
  sync: playgroundSync,
  changedPaths: ["playground", "README.md"],
}), false, "cleanup must not close a user PR that imitates a sync branch");
assert.equal(isAcceptedSynchronizationCandidate({
  status: "behind",
  aheadBy: 0,
  baseSha: "b".repeat(40),
  headSha: "a".repeat(40),
  acceptedSha: "b".repeat(40),
  candidateSha: "a".repeat(40),
}), true);
for (const comparison of [
  { status: "ahead", aheadBy: 1 },
  { status: "diverged", aheadBy: 1 },
  { status: "behind", aheadBy: 1 },
  { status: "behind", aheadBy: 0, baseSha: "c".repeat(40) },
]) {
  assert.equal(isAcceptedSynchronizationCandidate({
    status: "behind",
    aheadBy: 0,
    baseSha: "b".repeat(40),
    headSha: "a".repeat(40),
    acceptedSha: "b".repeat(40),
    candidateSha: "a".repeat(40),
    ...comparison,
  }), false, "cleanup must fail closed unless the child SHA is proven accepted");
}
assert.match(integrationWorkflow, /cleanup-accepted-submodule-sync-prs:[\s\S]*?github\.event_name == 'push'[\s\S]*?github\.ref == 'refs\/heads\/main'/);
assert.match(integrationWorkflow, /repositories: workspace[\s\S]*?permission-pull-requests: write/);
assert.match(integrationWorkflow, /listFiles[\s\S]*?isManagedSynchronizationPullRequest/);
assert.match(integrationWorkflow, /compare\/\$\{acceptedSha\}\.\.\.\$\{sync\.candidateSha\}/);
assert.match(integrationWorkflow, /if \(!accepted\)[\s\S]*?Keeping \$\{sync\.submodule\} PR #\$\{pr\.number\}/);

assert.match(syncWorkflow, /repository_dispatch:\s*\n\s*types: \[submodule_ci_succeeded, flutter_ci_succeeded\]/);
assert.match(syncWorkflow, /workflow_dispatch:\s*\n\s*inputs:/);
assert.match(syncWorkflow, /concurrency:[\s\S]*?sync-submodule-\$\{\{[\s\S]*?cancel-in-progress: false/,
  "root synchronization must not cancel the active per-child sync; stale events are rejected after checkout");
assert.match(syncWorkflow, /retry_transient_git_fetch\(\)/,
  "root synchronization must use a bounded retry wrapper for Git fetches");
const getWorkflowRunApiIndex = syncWorkflow.indexOf('github.rest.actions.getWorkflowRun');
const listWorkflowRunsApiIndex = syncWorkflow.indexOf('github.rest.actions.listWorkflowRuns');
assert.ok(getWorkflowRunApiIndex > 0 && syncWorkflow.lastIndexOf('retryTransientGitHubRequest', getWorkflowRunApiIndex) > 0,
  "child workflow-run verification must use the bounded transient GitHub API retry");
assert.ok(listWorkflowRunsApiIndex > getWorkflowRunApiIndex &&
  syncWorkflow.lastIndexOf('retryTransientGitHubRequest', listWorkflowRunsApiIndex) > getWorkflowRunApiIndex,
"newer-success stale detection must use the bounded transient GitHub API retry");
const retryWrapperStart = syncWorkflow.indexOf("retry_transient_git_fetch() {");
const retryWrapperEnd = syncWorkflow.indexOf("\n          }\n\n          test -z", retryWrapperStart);
const retryWrapper = syncWorkflow.slice(retryWrapperStart, retryWrapperEnd + "\n          }".length);
assert.notEqual(retryWrapperStart, -1, "retry wrapper must exist in the root sync step");
assert.notEqual(retryWrapperEnd, -1, "retry wrapper must end before gitlink staging");
assert.ok(retryWrapper.includes("local max_attempts=2"),
  "provider fetch retry must have a fixed two-attempt budget");
assert.ok(retryWrapper.includes("retrying once after 10 seconds"),
  "provider fetch retry must use a bounded delay and at most one retry");
assert.ok(retryWrapper.includes("! grep -Eiq") && retryWrapper.includes("returned error: (429|500|502|503|504)"),
  "provider fetch retry must be limited to classified transient network errors");

const retryTempDirectory = fs.mkdtempSync(path.join(os.tmpdir(), "relgeo-provider-fetch-retry-"));
const fakeBinDirectory = path.join(retryTempDirectory, "bin");
fs.mkdirSync(fakeBinDirectory);
const counterPath = path.join(retryTempDirectory, "git-count");
const sleepLogPath = path.join(retryTempDirectory, "sleep-log");
fs.writeFileSync(path.join(fakeBinDirectory, "git"), `#!/usr/bin/env bash
count="$(cat "$FAKE_GIT_COUNTER" 2>/dev/null || echo 0)"
count=$((count + 1))
printf '%s' "$count" > "$FAKE_GIT_COUNTER"
case "$FAKE_GIT_MODE" in
  transient-success)
    if [ "$count" -eq 1 ]; then
      echo "fatal: unable to access remote: The requested URL returned error: 503" >&2
      exit 1
    fi
    echo "fetch succeeded"
    ;;
  transient-exhausted)
    echo "fatal: unable to access remote: The requested URL returned error: 503" >&2
    exit 1
    ;;
  deterministic)
    echo "fatal: couldn't find remote ref requested-sha" >&2
    exit 128
    ;;
  *)
    echo "unknown fake mode" >&2
    exit 2
    ;;
esac
`);
fs.writeFileSync(path.join(fakeBinDirectory, "sleep"), `#!/usr/bin/env bash
printf '%s\\n' "$1" >> "$FAKE_SLEEP_LOG"
`);
fs.chmodSync(path.join(fakeBinDirectory, "git"), 0o755);
fs.chmodSync(path.join(fakeBinDirectory, "sleep"), 0o755);

const runInjectedFetch = (mode) => {
  fs.writeFileSync(counterPath, "0");
  fs.writeFileSync(sleepLogPath, "");
  const env = {
    ...process.env,
    PATH: `${fakeBinDirectory}:${process.env.PATH}`,
    FAKE_GIT_COUNTER: counterPath,
    FAKE_GIT_MODE: mode,
    FAKE_SLEEP_LOG: sleepLogPath,
  };
  const functionSource = retryWrapper.replace(/^ {10}/gm, "");
  return spawnSync(
    "bash",
    ["-c", `${functionSource}\nretry_transient_git_fetch injected git fetch`],
    { encoding: "utf8", env },
  );
};

try {
  const recoveredFetch = runInjectedFetch("transient-success");
  assert.equal(recoveredFetch.status, 0, recoveredFetch.stderr);
  assert.equal(fs.readFileSync(counterPath, "utf8"), "2",
    "a transient 503 must retry once and stop after recovery");
  assert.equal(fs.readFileSync(sleepLogPath, "utf8"), "10\n",
    "a transient retry must use the configured 10-second backoff");

  const deterministicFailure = runInjectedFetch("deterministic");
  assert.equal(deterministicFailure.status, 128);
  assert.equal(fs.readFileSync(counterPath, "utf8"), "1",
    "a missing remote ref must fail without retry");
  assert.equal(fs.readFileSync(sleepLogPath, "utf8"), "",
    "a deterministic failure must not sleep or retry");

  const exhaustedFetch = runInjectedFetch("transient-exhausted");
  assert.equal(exhaustedFetch.status, 1);
  assert.equal(fs.readFileSync(counterPath, "utf8"), "2",
    "transient failures must stop at the two-attempt budget");
} finally {
  fs.rmSync(retryTempDirectory, { recursive: true, force: true });
}

const apiSleeps = [];
const apiRetries = [];
let apiAttempts = 0;
const apiResult = await retryTransientGitHubRequest(async () => {
  apiAttempts += 1;
  if (apiAttempts === 1) throw Object.assign(new Error('temporary API failure'), { status: 503 });
  return { data: { id: 42 } };
}, {
  sleep: async (ms) => apiSleeps.push(ms),
  onRetry: (retry) => apiRetries.push(retry),
});
assert.equal(apiResult.data.id, 42);
assert.equal(apiAttempts, 2, "a transient GitHub API 503 must retry exactly once");
assert.deepEqual(apiSleeps, [10_000], "a transient GitHub API retry must use the fixed backoff");
assert.deepEqual(apiRetries, [{ attempt: 1, backoffMs: 10_000 }]);

let resetConnectionAttempts = 0;
const resetConnectionSleeps = [];
const resetConnectionResult = await retryTransientGitHubRequest(async () => {
  resetConnectionAttempts += 1;
  if (resetConnectionAttempts === 1) throw Object.assign(new Error('connection reset'), { code: 'ECONNRESET' });
  return 'connected';
}, { sleep: async (ms) => resetConnectionSleeps.push(ms) });
assert.equal(resetConnectionResult, 'connected');
assert.equal(resetConnectionAttempts, 2, "a transient network reset must retry exactly once");
assert.deepEqual(resetConnectionSleeps, [10_000]);

let missingRunAttempts = 0;
await assert.rejects(retryTransientGitHubRequest(async () => {
  missingRunAttempts += 1;
  throw Object.assign(new Error('run not found'), { status: 404 });
}, { sleep: async () => assert.fail('a missing run must not retry') }));
assert.equal(missingRunAttempts, 1, "a missing GitHub workflow run must fail without retry");

let forbiddenAttempts = 0;
await assert.rejects(retryTransientGitHubRequest(async () => {
  forbiddenAttempts += 1;
  throw Object.assign(new Error('forbidden'), { status: 403 });
}, { sleep: async () => assert.fail('a permission failure must not retry') }));
assert.equal(forbiddenAttempts, 1, "a GitHub API permission failure must fail without retry");

let exhaustedApiAttempts = 0;
const exhaustedApiSleeps = [];
await assert.rejects(retryTransientGitHubRequest(async () => {
  exhaustedApiAttempts += 1;
  throw Object.assign(new Error('temporary API failure'), { status: 502 });
}, { sleep: async (ms) => exhaustedApiSleeps.push(ms) }));
assert.equal(exhaustedApiAttempts, 2, "GitHub API transient failures must stop at the two-attempt budget");
assert.deepEqual(exhaustedApiSleeps, [10_000]);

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
assert.match(policy, /parseSynchronizationPullRequestBranch/);
assert.match(policy, /isAcceptedSynchronizationCandidate/);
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
assert.doesNotMatch(syncWorkflow, /merge-base --is-ancestor "\$current_sha" "\$SUBMODULE_SHA"/,
  "a successful current main revision may replace a squash-divergent accepted gitlink");
assert.match(syncWorkflow, /merge-base --is-ancestor "\$SUBMODULE_SHA" "\$main_sha"/,
  "the synchronized child revision must still be reachable from child main");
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

console.log("Child-CI synchronization contract tests passed: allowlist, exact run validation, bounded Git fetch and GitHub API retry injection, concurrency, gitlink staging, baseline regeneration, PR flow, and child dispatch metadata.");
