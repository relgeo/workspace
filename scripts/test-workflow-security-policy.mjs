#!/usr/bin/env node

import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const workflowRoot = path.join(root, ".github", "workflows");
const workflowNames = fs.readdirSync(workflowRoot)
  .filter((name) => /\.ya?ml$/i.test(name))
  .sort();

function listModules(directory) {
  if (!fs.existsSync(directory)) return [];

  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const entryPath = path.join(directory, entry.name);
    if (entry.isDirectory() && [".git", "node_modules"].includes(entry.name)) {
      return [];
    }
    return entry.isDirectory()
      ? listModules(entryPath)
      : entry.isFile() && entry.name.endsWith(".mjs") ? [entryPath] : [];
  });
}

function assertRevisionDrivenModules(directory) {
  for (const modulePath of listModules(directory)) {
    const source = fs.readFileSync(modulePath, "utf8");
    assert.doesNotMatch(
      source,
      /(?<![a-f0-9])[a-f0-9]{40}(?![a-f0-9])/i,
      `${path.relative(root, modulePath)} must resolve repository revisions from evidence/baseline instead of hardcoding commit SHAs`,
    );
  }
}

assertRevisionDrivenModules(path.join(root, "scripts"));

const integrationWorkflow = fs.readFileSync(path.join(workflowRoot, "integration.yml"), "utf8");
assert.match(integrationWorkflow, /cleanup-accepted-submodule-sync-prs:[\s\S]*?timeout-minutes:\s*10/,
  "accepted synchronization PR cleanup must be time-bounded");
assert.match(integrationWorkflow, /cleanup-accepted-submodule-sync-prs:[\s\S]*?repositories: workspace[\s\S]*?permission-pull-requests: write/,
  "accepted synchronization PR cleanup must scope its write token to workspace PRs");
assert.match(integrationWorkflow, /isManagedSynchronizationPullRequest[\s\S]*?isAcceptedSynchronizationCandidate/,
  "accepted synchronization cleanup must verify automation PR identity before ancestry checks");

const baseline = JSON.parse(
  fs.readFileSync(path.join(root, "docs", "integration-baseline.json"), "utf8"),
);

for (const entry of baseline.submodules) {
  assertRevisionDrivenModules(path.join(root, entry.path));
}

const activeWorkflowFiles = workflowNames.map((name) =>
  path.join(workflowRoot, name),
);
for (const entry of baseline.submodules) {
  const childWorkflowRoot = path.join(root, entry.path, ".github", "workflows");
  if (!fs.existsSync(childWorkflowRoot)) continue;
  const childWorkflowNames = fs.readdirSync(childWorkflowRoot)
    .filter((file) => /\.ya?ml$/i.test(file));
  for (const name of childWorkflowNames) {
    activeWorkflowFiles.push(path.join(childWorkflowRoot, name));
  }
}

const frozenEvidenceValidators = [
  "scripts/check-canonical-orchestration-evidence.mjs",
  "scripts/check-mcp-residual-audit.mjs",
  "scripts/check-mcp-setup-operations-compatibility-closure.mjs",
  "scripts/check-mcp-task-specific-verification.mjs",
  "scripts/check-mcp-goal-closure-compact.mjs",
  "canonical:verification:check",
];

for (const workflowFile of activeWorkflowFiles) {
  const source = fs.readFileSync(workflowFile, "utf8");
  // SHA-pinned third-party actions are a separate supply-chain control. A
  // literal commit SHA elsewhere in a workflow can silently pin a RelGeo
  // consumer and require a code edit for every upstream revision.
  const withoutActionPins = source.replace(
    /^\s*uses:\s*[^@\s]+@[0-9a-f]{40}\s*$/gim,
    "",
  );
  assert.doesNotMatch(
    withoutActionPins,
    /(?<![a-f0-9])[a-f0-9]{40}(?![a-f0-9])/i,
    `${path.relative(root, workflowFile)} must resolve RelGeo revisions dynamically`,
  );
  for (const validator of frozenEvidenceValidators) {
    assert.ok(
      !source.includes(validator),
      `${path.relative(root, workflowFile)} must not run frozen, revision-pinned audit evidence as a live gate`,
    );
  }
}
const capabilityProposalWorkflow = fs.readFileSync(path.join(workflowRoot, "propose-capability-evidence.yml"), "utf8");
const capabilitySourceScope = fs.readFileSync(path.join(root, "scripts/capability-evidence-source-scope.mjs"), "utf8");

for (const sourcePath of ["playground", "relgeo.github.io", "spec"]) {
  assert.ok(capabilityProposalWorkflow.includes(`- '${sourcePath}'`),
    `Capability evidence freshness must be recomputed when ${sourcePath} moves in the accepted root graph`);
}
assert.match(capabilityProposalWorkflow, /node scripts\/capability-evidence-source-scope\.mjs/,
  "capability proposal auto-merge must use the tested source-scope classifier");
for (const graphMetadataPath of ["docs/integration-baseline.json", "docs/compatibility-matrix.json"]) {
  assert.ok(capabilitySourceScope.includes(`"${graphMetadataPath}"`),
    `${graphMetadataPath} changes must be recognized as accepted graph metadata`);
}
assert.match(capabilityProposalWorkflow, /currentStatusChange === 'none'/,
  "freshness proposal auto-merge must never promote capability status");

assert.deepEqual(workflowNames, [
  "audit-github-app-installation-scope.yml",
  "coordinated-candidate-integration.yml",
  "ingest-child-ci-evidence.yml",
  "ingest-pages-deployment-evidence.yml",
  "ingest-release-consumer-refresh-evidence.yml",
  "ingest-release-evidence.yml",
  "ingest-root-integration-evidence.yml",
  "integration.yml",
  "propose-capability-evidence.yml",
  "refresh-published-consumer-lockfiles.yml",
  "sync-validated-submodule-after-ci.yml",
  "validate-release-record.yml",
]);

for (const name of workflowNames) {
  const source = fs.readFileSync(path.join(workflowRoot, name), "utf8");
  if ([
    "audit-github-app-installation-scope.yml",
    "refresh-published-consumer-lockfiles.yml",
    "ingest-child-ci-evidence.yml",
    "ingest-release-evidence.yml",
    "ingest-release-consumer-refresh-evidence.yml",
    "ingest-root-integration-evidence.yml",
    "ingest-pages-deployment-evidence.yml",
    "propose-capability-evidence.yml",
    "sync-validated-submodule-after-ci.yml",
    "validate-release-record.yml",
  ].includes(name)) {
    assert.match(source, /concurrency:[\s\S]*?cancel-in-progress:\s*false/,
      `${name} must keep an active cross-repository side effect running`);
  } else if (name === "integration.yml") {
    assert.match(source, /cancel-in-progress:\s*\$\{\{ github\.event_name == 'pull_request' \}\}/,
      `${name} must cancel superseded PR runs without replacing accepted main runs`);
  } else {
    assert.match(source, /concurrency:[\s\S]*?cancel-in-progress:\s*true/,
      `${name} must cancel superseded runs`);
  }
  assert.match(source, /timeout-minutes:\s*\d+/,
    `${name} must have a bounded job timeout`);

  const checkoutCount = (source.match(/uses:\s*actions\/checkout@/g) ?? []).length;
  const credentialFreeCheckoutCount = (source.match(/persist-credentials:\s*false/g) ?? []).length;
  assert.equal(credentialFreeCheckoutCount, checkoutCount,
    `${name} must disable checkout credential persistence`);
  assert.doesNotMatch(source, /^\s{2}actions:\s*write/m,
    `${name} must not request Actions write permission`);

  if ([
    "ingest-child-ci-evidence.yml",
    "ingest-pages-deployment-evidence.yml",
    "ingest-release-evidence.yml",
    "ingest-root-integration-evidence.yml",
  ].includes(name)) {
    assert.match(source, /id: evidence-pr-attempt-1[\s\S]*?continue-on-error: true[\s\S]*?peter-evans\/create-pull-request@v7/,
      `${name} must allow one retry after transient PR branch push failures`);
    assert.match(source, /Retry opening [^\n]+ once\n\s+if: [^\n]*steps\.evidence-pr-attempt-1\.outcome == 'failure'[\s\S]*?id: evidence-pr-attempt-2[\s\S]*?peter-evans\/create-pull-request@v7/,
      `${name} must retry PR creation only when the first attempt fails`);
    assert.match(source, /Fail if [^\n]+ after retry[\s\S]*?steps\.evidence-pr-attempt-2\.outcome == 'failure'[\s\S]*?exit 1/,
      `${name} must fail visibly when both PR creation attempts fail`);
    assert.match(source, /pull-request-number[\s\S]*?evidence-pr-attempt-2\.outputs\.pull-request-number/,
      `${name} must enable auto-merge for the PR created by either attempt`);
  }
}

const candidateWorkflow = fs.readFileSync(path.join(workflowRoot, "coordinated-candidate-integration.yml"), "utf8");
assert.match(candidateWorkflow, /on:\s*\n\s*pull_request:/,
  "coordinated source checks must run on pull requests");
assert.match(candidateWorkflow, /permissions:\s*\n\s*contents: read\s*\n\s*pull-requests: read/,
  "coordinated source checks must use a read-only token");
assert.doesNotMatch(candidateWorkflow, /\bsecrets\.|\b(?:contents|pull-requests|actions): write/,
  "coordinated source checks must not use secrets or write permissions");
assert.match(candidateWorkflow, /head\.repo\.full_name == github\.repository[\s\S]*?startsWith\(github\.head_ref, 'codex\/'\)/,
  "coordinated source checks must be restricted to same-repository Codex branches");
assert.match(candidateWorkflow, /prepare-coordinated-pr-graph\.mjs --apply-temporary/,
  "candidate revisions must be applied only to the temporary checkout");
assert.match(candidateWorkflow, /steps\.graph\.outputs\.count != '0'[\s\S]*?integration:gate/,
  "candidate integration must require resolved child candidates");

const integration = fs.readFileSync(path.join(workflowRoot, "integration.yml"), "utf8");
assert.match(integration, /if \[ "\$EVENT_NAME" = "pull_request" \]; then[\s\S]*?git merge-base "\$base" "\$HEAD_SHA"/,
  "PR scope classification must start from the merge-base to ignore unrelated base-only changes");
assert.match(integration, /git diff --name-only "\$diff_base" "\$HEAD_SHA"/,
  "scope classification must compare the PR merge-base with the PR head");
assert.match(integration, /Check workflow security and scope policy[\s\S]*?pnpm run workflow:security:test/,
  "canonical verify must execute the workflow scope/security contract");
assert.match(integration, /Check automatic package-version matrix synchronization[\s\S]*?pnpm run compatibility:package-version:sync:test/,
  "canonical Integration must exercise compatibility-matrix package-version sync failure guards");
assert.match(integration, /Check child CI synchronization contract[\s\S]*?pnpm run child-ci:contract:test/,
  "canonical verify must execute the root-sync workflow contract");
assert.match(integration, /Check joined integration evidence failure handling[\s\S]*?pnpm run integration:evidence:test/,
  "canonical verify must execute missing provenance/artifact evidence-join injections");
assert.match(integration, /Check partial release recovery failure handling[\s\S]*?pnpm run release:record:failure/,
  "canonical verify must execute partial-release recovery failure injections");
assert.match(integration, /Install Chromium for Pages-surface browser checks\s+if: needs\.scope\.outputs\.integration_scope == 'pages' \|\| needs\.scope\.outputs\.integration_scope == 'full'/,
  "candidate Chromium must be installed for both Pages-only and full product changes");
assert.match(integration, /Run Playground browser checks for Pages candidate\s+if: needs\.scope\.outputs\.integration_scope == 'pages' \|\| needs\.scope\.outputs\.integration_scope == 'full'/,
  "the current Playground candidate must receive browser verification for every product-graph integration run");
assert.match(integration, /permissions:\s*\n\s*contents:\s*read/);
assert.doesNotMatch(integration, /^ {2,4}(?:pull-requests|contents):\s*write\s*$/m,
  "Integration must keep the default workflow/job token read-only; write access must come from a scoped App token");
assert.match(integration, /Skip Pages dispatch when public surfaces are unchanged/);
assert.match(integration, /docs\/evidence\/ledger\/\[\^\/\]/);
assert.match(integration, /Defer Pages until release consumers are verified[\s\S]*?consumersVerified[\s\S]*?downstreamRefreshVerified[\s\S]*?record\.status === 'planned'/);
assert.match(integration, /steps\.pages-change\.outputs\.skip != 'true' && steps\.release-boundary\.outputs\.skip != 'true'[\s\S]*?Dispatch Pages build for the accepted root revision/);

const consumerEvidenceWorkflow = fs.readFileSync(
  path.join(workflowRoot, "ingest-release-consumer-refresh-evidence.yml"),
  "utf8",
);
assert.match(consumerEvidenceWorkflow, /workflow_run:[\s\S]*?workflows: \[Integration\][\s\S]*?types: \[completed\][\s\S]*?branches: \[main\]/,
  "release consumer evidence must be ingested only after Root Integration completes on main");
assert.match(consumerEvidenceWorkflow, /github\.event\.workflow_run\.conclusion == 'success'[\s\S]*?github\.event\.workflow_run\.event == 'push'[\s\S]*?head_branch == 'main'/,
  "release consumer evidence must require successful accepted-root Integration");
assert.match(consumerEvidenceWorkflow, /Require the public-registry gate from this exact Integration run[\s\S]*?job\.name === 'public'[\s\S]*?gate\.conclusion !== 'success'/,
  "consumer evidence must be gated by the public-registry job from the same Integration run");
assert.match(consumerEvidenceWorkflow, /RELEASE_RECORD="\$release_record"[\s\S]*?plan-consumer-lockfile-refresh\.mjs/,
  "consumer planning must use the normal release planner, including current matrix and registry checks");
assert.match(consumerEvidenceWorkflow, /submodules: recursive[\s\S]*?Verify exact consumer lockfiles and successful child CI/,
  "consumer evidence must inspect the accepted graph and exact consumer lockfiles");
assert.match(consumerEvidenceWorkflow, /state == 'ready' && steps\.plan\.outputs\.target_count != '0'/,
  "consumer evidence must proceed only with a registry-verified plan containing package targets");
assert.match(consumerEvidenceWorkflow, /target_count=\$\{affected\.length\}/,
  "consumer evidence must expose the number of affected release package-consumer targets");
assert.match(consumerEvidenceWorkflow, /if \(!target \|\| target\.packages\.length === 0\)[\s\S]*?not an affected package consumer/,
  "unaffected release consumers must not be marked verified without package-version evidence");
assert.match(consumerEvidenceWorkflow, /if \(consumer\.status === 'verified' && previous\)[\s\S]*?release evidence is already current/,
  "already verified consumers with the exact current gitlink/package evidence must not create a repeating evidence-PR loop");
assert.match(consumerEvidenceWorkflow, /Release consumer \$\{consumer\.path\} is missing from the dependency graph/,
  "token scope resolution must fail closed when a release consumer is absent from the dependency graph");
assert.match(consumerEvidenceWorkflow, /update-release-consumer-refresh-evidence\.mjs[\s\S]*?create-pull-request@v7[\s\S]*?Enable auto-merge after root checks pass/,
  "verified consumer results must update the release record through a checked root PR");
assert.match(consumerEvidenceWorkflow, /permission-actions: read[\s\S]*?permission-pull-requests: read/,
  "consumer provider inspection must use read-only App permissions");
const consumerWorkflowPermissions = consumerEvidenceWorkflow.match(/^permissions:\n((?:[ \t]+[a-z-]+:\s*[a-z]+\s*\n)+)/m)?.[1] ?? "";
assert.ok(consumerWorkflowPermissions && !/\bwrite\b/.test(consumerWorkflowPermissions),
  "the workflow GITHUB_TOKEN must remain read-only");

const sync = fs.readFileSync(
  path.join(workflowRoot, "sync-validated-submodule-after-ci.yml"),
  "utf8",
);
assert.match(sync, /Synchronize a published package version into the compatibility matrix[\s\S]*?sync-compatibility-package-version\.mjs --path=/,
  "validated child sync must regenerate package versions in the compatibility matrix from the exact child checkout");
assert.match(sync, /permissions:\s*\n\s*contents:\s*read/);
assert.match(sync, /persist-credentials:\s*false/);
assert.match(sync, /ref:\s*main[\s\S]*?fetch-depth:\s*0[\s\S]*?persist-credentials:\s*false/);
assert.match(sync, /repository_dispatch:/);
assert.match(sync, /peter-evans\/create-pull-request@v7/);
assert.match(sync, /permission-contents: write[\s\S]*?permission-pull-requests: write/);

const consumerRefresh = fs.readFileSync(
  path.join(workflowRoot, "refresh-published-consumer-lockfiles.yml"),
  "utf8",
);
assert.match(consumerRefresh, /permission-actions:\s*read[\s\S]*?permission-contents:\s*write[\s\S]*?permission-pull-requests:\s*write/);
assert.match(consumerRefresh, /repositories:\s*\$\{\{ matrix\.target\.repositoryName \}\}/);
assert.match(consumerRefresh, /schedule:\s*\n\s+- cron: ["']\*\/15 \* \* \* \*["']/,
  "planned package-consumer refreshes must retry on a bounded recurring schedule");
assert.match(consumerRefresh, /group: consumer-lockfile-refresh-main[\s\S]*?cancel-in-progress: false/,
  "scheduled and push-triggered consumer refresh attempts must not overlap or cancel active work");
assert.match(consumerRefresh, /enablePullRequestAutoMerge/);
assert.match(consumerRefresh, /Validate release candidate record/);
assert.doesNotMatch(consumerRefresh, /persist-credentials:\s*true/);
assert.match(consumerRefresh, /includes\('clean status'\)/,
  "consumer direct-merge fallback must only handle GitHub's already-clean PR response");
assert.match(consumerRefresh, /latestPull\.head\.sha !== expectedHead/,
  "consumer direct-merge fallback must recheck the exact validated PR head");
assert.match(consumerRefresh, /merge\([\s\S]*?sha:\s*expectedHead/,
  "consumer direct-merge fallback must pass the validated head SHA to GitHub");

const consumerPlan = fs.readFileSync(path.join(root, "scripts", "plan-consumer-lockfile-refresh.mjs"), "utf8");
assert.match(consumerPlan, /record\.status === "partial"/);
assert.match(consumerPlan, /record\.status === "planned"/);
assert.match(consumerPlan, /registry verification passes for/);
assert.match(consumerPlan, /selectConsumerRefreshRecord/,
  "scheduled retries must select a planned release instead of an older completed record");

const releaseValidation = fs.readFileSync(path.join(workflowRoot, "validate-release-record.yml"), "utf8");
assert.match(releaseValidation, /status="\$\(node -e/);
assert.match(releaseValidation, /if: steps\.release\.outputs\.status == 'completed'/);

const releaseEvidence = fs.readFileSync(path.join(workflowRoot, "ingest-release-evidence.yml"), "utf8");
assert.match(releaseEvidence, /Check for completed release validation artifact/);
assert.match(releaseEvidence, /steps\.release-artifact\.outputs\.present == 'true'/);

const evidenceIngestion = fs.readFileSync(
  path.join(workflowRoot, "ingest-root-integration-evidence.yml"),
  "utf8",
);
assert.match(integrationWorkflow, /workflow:root-pages-summary:test/);
assert.match(integrationWorkflow, /summarize-root-pages-stage-evidence\.mjs[\s\S]*root-pages-stage-summary\.json/);
assert.match(integrationWorkflow, /Upload root-to-Pages stage summary[\s\S]*?retention-days: 90/);
assert.match(integrationWorkflow, /Test evidence artifact expiry classification[\s\S]*?evidence:artifact-retention:test/);
assert.match(integrationWorkflow, /Create read-only token for artifact metadata audit\n\s+if: github\.event_name == 'push' && github\.ref == 'refs\/heads\/main'\n\s+continue-on-error: true[\s\S]*?repositories: workspace,relgeo\.github\.io[\s\S]*?permission-actions: read/);
assert.match(integrationWorkflow, /Generate evidence artifact retention summary[\s\S]*?RELGEO_ARTIFACT_AUDIT_TOKEN:[\s\S]*?evidence:artifact-retention:summary[\s\S]*?provider-audit=\$\{\{ github\.event_name == 'push' && github\.ref == 'refs\/heads\/main' \}\}[\s\S]*evidence-artifact-retention\.json/);
assert.match(integrationWorkflow, /Upload evidence artifact retention summary[\s\S]*?evidence-artifact-retention\.json[\s\S]*?retention-days: 90/);
assert.match(integrationWorkflow, /Create read-only token for GitHub App scope audit[\s\S]*?permission-contents: read/);
assert.match(integrationWorkflow, /Audit GitHub App installation repository scope[\s\S]*?RELGEO_APP_INSTALLATION_TOKEN/);
assert.match(integrationWorkflow, /Create read-only token for GitHub App scope audit\n\s+if: github\.event_name == 'push' && github\.ref == 'refs\/heads\/main'/);
const appScopeWorkflow = fs.readFileSync(path.join(workflowRoot, "audit-github-app-installation-scope.yml"), "utf8");
assert.match(appScopeWorkflow, /workflow_dispatch:/);
assert.match(appScopeWorkflow, /if: github\.ref == 'refs\/heads\/main'/);
assert.match(appScopeWorkflow, /permissions:\s*\n\s*contents:\s*read/);
assert.match(appScopeWorkflow, /permission-contents: read/);
assert.match(appScopeWorkflow, /check-github-app-installation-scope\.mjs/);
assert.match(integrationWorkflow, /workflow:app-scope:test/);
assert.match(evidenceIngestion, /workflow_run:[\s\S]*?workflows: \[Integration\]/);
assert.match(evidenceIngestion, /workflow_run\.conclusion == 'success'/);
assert.match(evidenceIngestion, /workflow_run\.event == 'push'/);
assert.match(evidenceIngestion, /workflow_run\.head_branch == 'main'/);
assert.match(evidenceIngestion, /permission-actions: read[\s\S]*?permission-contents: write[\s\S]*?permission-pull-requests: write/);
assert.match(evidenceIngestion, /record-root-integration-evidence\.mjs/);
assert.match(evidenceIngestion, /peter-evans\/create-pull-request@v7/);
assert.match(evidenceIngestion, /enablePullRequestAutoMerge/);
assert.match(evidenceIngestion, /git diff --name-only "\$\{SOURCE_SHA\}\^1" "\$SOURCE_SHA" -- docs\/evidence\/ledger \| grep -Eq '\\\.json\$'/);
assert.match(evidenceIngestion, /persist-credentials: false/);

const pagesEvidenceIngestion = fs.readFileSync(
  path.join(workflowRoot, "ingest-pages-deployment-evidence.yml"),
  "utf8",
);
assert.match(pagesEvidenceIngestion, /repository_dispatch:[\s\S]*?types: \[pages_deployment_succeeded\]/);
assert.match(pagesEvidenceIngestion, /repositories: relgeo\.github\.io[\s\S]*?permission-actions: read/);
assert.match(pagesEvidenceIngestion, /actions\/download-artifact@v8/);
assert.match(pagesEvidenceIngestion, /digest-mismatch: error/);
assert.match(pagesEvidenceIngestion, /record-pages-deployment-evidence\.mjs/);
assert.match(pagesEvidenceIngestion, /repositories: workspace[\s\S]*?permission-contents: write[\s\S]*?permission-pull-requests: write/);
assert.match(pagesEvidenceIngestion, /enablePullRequestAutoMerge/);
assert.match(pagesEvidenceIngestion, /persist-credentials: false/);

const pagesWorkflow = fs.readFileSync(
  path.join(root, "relgeo.github.io", ".github", "workflows", "pages.yml"),
  "utf8",
);
const pagesNotifier = fs.readFileSync(
  path.join(root, "relgeo.github.io", ".github", "workflows", "notify-workspace.yml"),
  "utf8",
);
assert.match(pagesWorkflow, /Prepare deployment evidence artifact[\s\S]*?publicSmoke: 'passed'/);
assert.match(pagesWorkflow, /Upload deployment evidence artifact[\s\S]*?path: pages-evidence\/pages-deployment\.json[\s\S]*?retention-days: 90/);
assert.match(pagesNotifier, /github\.event\.workflow_run\.event == 'workflow_dispatch'/);
assert.match(pagesNotifier, /pages_deployment_succeeded/);
assert.match(pagesNotifier, /permission-actions: read/);
assert.match(pagesNotifier, /actions\/download-artifact@v8[\s\S]*?digest-mismatch: error/);

console.log("Workflow security policy passed: dynamic RelGeo revisions, bounded runs, credential-free checkout, and least-privilege permissions.");
