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

assert.deepEqual(workflowNames, [
  "ingest-pages-deployment-evidence.yml",
  "ingest-root-integration-evidence.yml",
  "integration.yml",
  "refresh-published-consumer-lockfiles.yml",
  "sync-validated-submodule-after-ci.yml",
]);

for (const name of workflowNames) {
  const source = fs.readFileSync(path.join(workflowRoot, name), "utf8");
  if (name === "refresh-published-consumer-lockfiles.yml" || name === "ingest-root-integration-evidence.yml" || name === "ingest-pages-deployment-evidence.yml") {
    assert.match(source, /concurrency:[\s\S]*?cancel-in-progress:\s*false/,
      `${name} must keep an active cross-repository side effect running`);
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
  assert.doesNotMatch(source, /actions:\s*write/,
    `${name} must not request Actions write permission`);
}

const integration = fs.readFileSync(path.join(workflowRoot, "integration.yml"), "utf8");
assert.match(integration, /permissions:\s*\n\s*contents:\s*read/);
assert.doesNotMatch(integration, /pull-requests:\s*write|contents:\s*write/);
assert.match(integration, /Skip Pages dispatch for ledger-only updates[\s\S]*?docs\/evidence\/ledger\/\[\^\/\]\+\\\.json\$/);
assert.match(integration, /steps\.pages-change\.outputs\.skip != 'true'[\s\S]*?Dispatch Pages build for the accepted root revision/);

const sync = fs.readFileSync(
  path.join(workflowRoot, "sync-validated-submodule-after-ci.yml"),
  "utf8",
);
assert.match(sync, /permissions:\s*\n\s*contents:\s*write\n\s*pull-requests:\s*write\n\s*actions:\s*read/);
assert.match(sync, /persist-credentials:\s*false/);
assert.match(sync, /repository_dispatch:/);
assert.match(sync, /peter-evans\/create-pull-request@v7/);

const consumerRefresh = fs.readFileSync(
  path.join(workflowRoot, "refresh-published-consumer-lockfiles.yml"),
  "utf8",
);
assert.match(consumerRefresh, /permission-actions:\s*read[\s\S]*?permission-contents:\s*write[\s\S]*?permission-pull-requests:\s*write/);
assert.match(consumerRefresh, /repositories:\s*\$\{\{ matrix\.target\.repositoryName \}\}/);
assert.match(consumerRefresh, /enablePullRequestAutoMerge/);
assert.doesNotMatch(consumerRefresh, /persist-credentials:\s*true/);

const evidenceIngestion = fs.readFileSync(
  path.join(workflowRoot, "ingest-root-integration-evidence.yml"),
  "utf8",
);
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

console.log("Workflow security policy passed: bounded runs, credential-free checkout, and least-privilege permissions.");
