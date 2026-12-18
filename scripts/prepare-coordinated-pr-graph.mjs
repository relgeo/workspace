#!/usr/bin/env node

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

const shaPattern = /^[0-9a-f]{40}$/;

export function selectPullRequest(pullRequests, repository, branch) {
  const matching = pullRequests.filter((pr) =>
    pr.state === 'open' && pr.head?.ref === branch &&
    pr.head?.repo?.full_name?.toLowerCase() === repository.toLowerCase() &&
    pr.base?.repo?.full_name?.toLowerCase() === repository.toLowerCase());
  if (matching.length > 1) throw new Error(`Ambiguous open PRs for ${repository} ${branch}`);
  const pr = matching[0];
  if (!pr) return null;
  if (!shaPattern.test(pr.head.sha)) throw new Error(`Invalid PR revision for ${repository}`);
  return { repository, number: pr.number, revision: pr.head.sha, url: pr.html_url };
}

function git(args, cwd = process.cwd()) {
  return execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] }).trim();
}

function main() {
  const branch = process.env.GITHUB_HEAD_REF;
  if (!branch?.startsWith('codex/')) throw new Error('A same-repository codex PR branch is required');
  git(['check-ref-format', '--branch', branch]);
  const entries = git(['config', '--file', '.gitmodules', '--get-regexp', '^submodule\\..*\\.path$'])
    .split('\n').map((line) => {
      const match = line.match(/^(submodule\..*)\.path (\S+)$/);
      if (!match) throw new Error(`Invalid submodule entry: ${line}`);
      const [, section, submodulePath] = match;
      const url = git(['config', '--file', '.gitmodules', '--get', `${section}.url`]);
      const repository = url.match(/^https:\/\/github\.com\/(relgeo\/[A-Za-z0-9._-]+)\.git$/)?.[1];
      if (!repository || !/^[A-Za-z0-9._-]+$/.test(submodulePath) || submodulePath === '..') {
        throw new Error(`Unsupported submodule: ${submodulePath}`);
      }
      return { path: submodulePath, repository };
    });
  const candidates = [];
  for (const entry of entries) {
    const response = execFileSync('gh', ['api', '--paginate', '--method', 'GET',
      `repos/${entry.repository}/pulls`, '-f', 'state=open', '-f', `head=relgeo:${branch}`,
      '--jq', '.[] | @json'],
    { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] });
    const pr = selectPullRequest(response.trim().split('\n').filter(Boolean).map((line) => JSON.parse(line)), entry.repository, branch);
    if (pr) candidates.push({ ...entry, ...pr });
  }
  const graph = {
    scope: 'temporary coordinated PR source graph',
    rootRevision: git(['rev-parse', 'HEAD']), branch, candidates,
    limitation: 'Candidate source evidence only. No accepted gitlinks, releases, or deployments are changed.',
  };
  console.log(JSON.stringify(graph, null, 2));
  if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `count=${candidates.length}\n`);
  if (!process.argv.includes('--apply-temporary')) return;
  if (process.env.GITHUB_ACTIONS !== 'true') throw new Error('Temporary graph application is restricted to CI checkouts');
  if (git(['status', '--porcelain'])) throw new Error('Temporary graph requires a clean checkout');
  const output = path.resolve('.local/coordinated-pr-graph.json');
  fs.mkdirSync(path.dirname(output), { recursive: true });
  fs.writeFileSync(output, JSON.stringify(graph, null, 2) + '\n');
  if (!candidates.length) return;
  for (const candidate of candidates) {
    git(['fetch', '--no-tags', 'origin', candidate.revision], candidate.path);
    git(['checkout', '--detach', candidate.revision], candidate.path);
    if (git(['status', '--porcelain'], candidate.path)) throw new Error(`Dirty candidate ${candidate.path}`);
    git(['update-index', '--cacheinfo', `160000,${candidate.revision},${candidate.path}`]);
  }
  execFileSync(process.execPath, ['scripts/verify-baseline.mjs', '--write'], { stdio: 'inherit' });
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) main();
