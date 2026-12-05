#!/usr/bin/env node

import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { assessCapabilityEvidenceFreshness } from './capability-evidence-freshness.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ledgerDir = path.join(root, 'docs/evidence/ledger');
const bindingsPath = path.join(root, 'docs/capability-map/cross-repository/evidence-bindings.json');
const outputPath = path.join(root, 'docs/capability-map/proposals/cross-repository-evidence-proposal.json');

function fail(message) {
  console.error(`[capability-evidence-proposal] ${message}`);
  process.exitCode = 1;
}

function isSha(value) {
  return typeof value === 'string' && /^[a-f0-9]{40}$/.test(value);
}

function isDigest(value) {
  return typeof value === 'string' && /^sha256:[a-f0-9]{64}$/.test(value);
}

function validCandidate(record, selector) {
  if (!record || !selector.recordTypes.includes(record.recordType)) return false;
  if (record.schemaVersion !== Number(record.recordType.match(/v([0-9]+)$/)?.[1])) return false;
  if (!isDigest(record.proofId)) return false;
  if (!record.proofIdentity || record.proofIdentity.repository !== selector.repository) return false;
  if (record.proofIdentity.workflowPath !== selector.workflowPath) return false;
  if (record.source?.repository !== selector.repository) return false;
  if (record.source?.workflowPath !== selector.workflowPath) return false;
  if (record.source?.conclusion !== selector.conclusion) return false;
  if (!/^https:\/\//.test(record.source?.runUrl ?? '')) return false;
  if (!isSha(record.source?.headSha) || !isSha(record.acceptedRootRevision)) return false;
  if (record.evidenceClass !== selector.evidenceClass) return false;
  if (record.deployment?.environment !== selector.environment) return false;
  if (record.deployment?.publicSmoke !== selector.publicSmoke) return false;
  if (!/^https:\/\//.test(record.deployment?.url ?? '')) return false;

  const revisions = new Map((record.relatedRevisions ?? []).map((item) => [item.role, item]));
  if (!selector.requiredRelatedRevisionRoles.every((role) => isSha(revisions.get(role)?.revision))) return false;
  if (record.proofIdentity.headSha !== record.source.headSha) return false;
  if (revisions.get('website-source')?.repository !== selector.repository
    || revisions.get('website-source')?.revision !== record.source.headSha) return false;
  if (!selector.requireArtifactDigest) return true;
  return Array.isArray(record.artifacts)
    && record.artifacts.some((artifact) => artifact.repository === selector.repository
      && artifact.runId === record.source.runId
      && isDigest(artifact.digest));
}

async function readJson(file) {
  return JSON.parse(await readFile(file, 'utf8'));
}

function currentRootGraph() {
  const entries = [];
  let current = null;
  const source = readFileSync(path.join(root, '.gitmodules'), 'utf8');
  for (const line of source.split(/\r?\n/)) {
    const section = line.match(/^\[submodule "(.+)"\]$/);
    if (section) {
      if (current) entries.push(current);
      current = { name: section[1] };
      continue;
    }
    const field = line.match(/^\s*(path|url)\s*=\s*(.+)$/);
    if (field && current) current[field[1]] = field[2].trim();
  }
  if (current) entries.push(current);

  const gitlinks = execFileSync('git', ['ls-tree', '-r', 'HEAD'], { cwd: root, encoding: 'utf8' });
  const byPath = new Map([...gitlinks.matchAll(/^160000 commit ([a-f0-9]{40})\t(.+)$/gm)]
    .map(([, revision, submodulePath]) => [submodulePath, revision]));
  return new Map(entries
    .filter((entry) => entry.path && entry.url)
    .map((entry) => {
      const repository = entry.url
        .replace(/^git@github\.com:/, '')
        .replace(/^https:\/\/github\.com\//, '')
        .replace(/\.git$/, '');
      return [repository, byPath.get(entry.path)];
    })
    .filter(([, revision]) => revision));
}

function acceptedRootIsAncestor(revision) {
  try {
    execFileSync('git', ['cat-file', '-e', `${revision}^{commit}`], { cwd: root, stdio: 'ignore' });
  } catch {
    return null;
  }
  try {
    execFileSync('git', ['merge-base', '--is-ancestor', revision, 'HEAD'], { cwd: root, stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

async function main() {
  const args = new Set(process.argv.slice(2));
  const check = args.has('--check');
  if (args.has('--write') && check) return fail('Use either --write or --check, not both.');
  if (process.argv.slice(2).some((arg) => !['--check', '--write'].includes(arg))) {
    return fail('Supported arguments: --write or --check.');
  }

  const registry = await readJson(bindingsPath);
  if (registry.schemaVersion !== 1 || !Array.isArray(registry.bindings) || registry.bindings.length === 0) {
    return fail('Evidence binding registry must use schemaVersion 1 and contain at least one binding.');
  }

  const ids = registry.bindings.map((binding) => binding.capabilityId);
  if (new Set(ids).size !== ids.length) return fail('Duplicate capabilityId in evidence binding registry.');

  const ledgerFiles = (await readdir(ledgerDir))
    .filter((name) => name.endsWith('.json') && !/^schema-v\d+\.json$/.test(name))
    .sort();
  const records = [];
  const proofIds = new Set();
  for (const name of ledgerFiles) {
    try {
      const record = await readJson(path.join(ledgerDir, name));
      if (!isDigest(record.proofId)) return fail(`Ledger record ${name} has an invalid proofId.`);
      if (proofIds.has(record.proofId)) return fail(`Duplicate proofId ${record.proofId} in the evidence ledger.`);
      proofIds.add(record.proofId);
      records.push({ name, record });
    } catch (error) {
      return fail(`Cannot parse ledger record ${name}: ${error.message}`);
    }
  }

  const proposals = [];
  const acceptedGraph = currentRootGraph();
  for (const binding of [...registry.bindings].sort((a, b) => a.capabilityId.localeCompare(b.capabilityId))) {
    if (!binding.capabilityId || !binding.capability || !binding.owner?.length || !binding.acceptanceCriterion || !binding.acceptanceSource) {
      return fail(`Binding ${binding.capabilityId ?? '(missing ID)'} is missing capability, owner, acceptance criterion, or source.`);
    }
    if (!['latest-matching-record', 'all-matching-records'].includes(binding.selection)) {
      return fail(`Binding ${binding.capabilityId} must declare a supported selection policy.`);
    }
    const matches = records
      .filter(({ record }) => validCandidate(record, binding.selector))
      .sort((a, b) => Date.parse(b.record.recordedAt) - Date.parse(a.record.recordedAt)
        || a.record.proofId.localeCompare(b.record.proofId));
    const selected = binding.selection === 'latest-matching-record' ? matches.slice(0, 1) : matches;

    for (const { name, record } of selected) {
      const freshness = assessCapabilityEvidenceFreshness({
        acceptedRootIsAncestor: acceptedRootIsAncestor(record.acceptedRootRevision),
        requiredRoles: binding.selector.requiredRelatedRevisionRoles,
        relatedRevisions: record.relatedRevisions ?? [],
        currentGraphByRepository: acceptedGraph,
      });
      proposals.push({
        capabilityId: binding.capabilityId,
        capability: binding.capability,
        owner: binding.owner,
        acceptanceCriterion: binding.acceptanceCriterion,
        acceptanceSource: binding.acceptanceSource,
        selectionPolicy: binding.selection,
        proposedAction: 'attach-evidence-reference-for-maintainer-review',
        currentStatusChange: 'none',
        evidence: {
          ledgerPath: `docs/evidence/ledger/${name}`,
          proofId: record.proofId,
          recordedAt: record.recordedAt,
          runUrl: record.source.runUrl,
          sourceRevision: record.source.headSha,
          acceptedRootRevision: record.acceptedRootRevision,
          relatedRevisions: [...(record.relatedRevisions ?? [])].sort((a, b) => a.role.localeCompare(b.role)),
          deploymentUrl: record.deployment.url,
          publicSmoke: record.deployment.publicSmoke,
          artifacts: [...(record.artifacts ?? [])]
            .filter((artifact) => isDigest(artifact.digest))
            .map(({ repository, runId, artifactId, name, digest, expiresAt }) => ({
              repository, runId, artifactId, name, digest, expiresAt
            }))
            .sort((a, b) => a.digest.localeCompare(b.digest)),
          claimLimit: record.claimLimit
        },
        freshness,
        reviewBoundary: 'Evidence candidate only. Freshness compares accepted-root ancestry and required source revisions with current root gitlinks. A maintainer still reviews status, scope, and remaining acceptance criteria; this proposal does not change the capability matrix.'
      });
    }
  }

  proposals.sort((a, b) => a.capabilityId.localeCompare(b.capabilityId)
    || a.evidence.proofId.localeCompare(b.evidence.proofId));
  const output = `${JSON.stringify({
    schemaVersion: 1,
    proposalType: 'relgeo-capability-evidence-proposal/v1',
    scope: registry.scope,
    generatedFrom: {
      bindingsPath: 'docs/capability-map/cross-repository/evidence-bindings.json'
    },
    proposals
  }, null, 2)}\n`;

  if (check) {
    const existing = await readFile(outputPath, 'utf8').catch(() => null);
    if (existing !== output) return fail('Generated proposal is stale; run `pnpm run capability:evidence:proposal` to refresh it.');
    console.log(`[capability-evidence-proposal] ${proposals.length} proposal(s) match the ledger.`);
    return;
  }

  if (!args.has('--write')) {
    process.stdout.write(output);
    return;
  }
  await mkdir(path.dirname(outputPath), { recursive: true });
  await writeFile(outputPath, output);
  console.log(`[capability-evidence-proposal] wrote ${path.relative(root, outputPath)} (${proposals.length} proposal(s)).`);
}

main().catch((error) => fail(error.stack ?? error.message));
