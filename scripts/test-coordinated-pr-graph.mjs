import assert from 'node:assert/strict';
import test from 'node:test';
import { selectPullRequest } from './prepare-coordinated-pr-graph.mjs';

const repository = 'relgeo/core';
const branch = 'codex/example';
const pr = { state: 'open', number: 1, html_url: 'https://github.com/relgeo/core/pull/1',
  head: { ref: branch, sha: 'a'.repeat(40), repo: { full_name: repository } },
  base: { repo: { full_name: repository } } };

test('selects only an open same-repository PR on the matching branch', () => {
  assert.equal(selectPullRequest([pr], repository, branch).revision, pr.head.sha);
  assert.equal(selectPullRequest([pr], repository, 'codex/other'), null);
  assert.equal(selectPullRequest([{ ...pr, state: 'closed' }], repository, branch), null);
  assert.equal(selectPullRequest([{ ...pr, head: { ...pr.head, repo: { full_name: 'fork/core' } } }], repository, branch), null);
  assert.equal(selectPullRequest([{ ...pr, base: { repo: { full_name: 'fork/core' } } }], repository, branch), null);
});

test('rejects ambiguous or invalid candidate revisions', () => {
  assert.throws(() => selectPullRequest([pr, pr], repository, branch), /Ambiguous/);
  assert.throws(() => selectPullRequest([{ ...pr, head: { ...pr.head, sha: 'invalid' } }], repository, branch), /Invalid/);
});
