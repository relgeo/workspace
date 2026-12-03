#!/usr/bin/env node

import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { access, readFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const playgroundDist = resolveArgument('--playground-dist', join(root, 'playground', 'dist'));
const websiteDist = resolveArgument('--website-dist', join(root, 'relgeo.github.io', 'dist'));

function resolveArgument(name, fallback) {
  const argument = process.argv.find((value) => value.startsWith(`${name}=`));
  return argument ? resolve(argument.slice(name.length + 1)) : fallback;
}

function gitRevision(repositoryPath) {
  return execFileSync('git', ['-C', repositoryPath, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
}

function assetReferences(html) {
  return [...html.matchAll(/(?:src|href)="\/playground\/(assets\/[^"?#]+)"/g)]
    .map(([, asset]) => asset)
    .sort();
}

async function readEntry(dist) {
  const htmlPath = join(dist, 'index.html');
  await access(htmlPath);
  const html = await readFile(htmlPath, 'utf8');
  assert.match(html, /<title>RelGeo Playground<\/title>/, `${dist}: title`);
  assert.match(html, /\/playground\/assets\//, `${dist}: Playground asset route`);
  return { html, assets: assetReferences(html) };
}

async function digest(path) {
  return createHash('sha256').update(await readFile(path)).digest('hex');
}

const source = await readEntry(playgroundDist);
const assembled = await readEntry(join(websiteDist, 'playground'));
assert.deepEqual(assembled.assets, source.assets, 'assembled entrypoint must use the same asset set');

const sourceProvenance = JSON.parse(await readFile(join(playgroundDist, 'playground-provenance.json'), 'utf8'));
const assembledProvenance = JSON.parse(await readFile(join(websiteDist, 'playground', 'playground-provenance.json'), 'utf8'));
const expectedRevision = gitRevision(join(root, 'playground'));
const expectedSpecRevision = gitRevision(join(root, 'spec'));
for (const [label, provenance] of [['source', sourceProvenance], ['assembled', assembledProvenance]]) {
  assert.equal(provenance.artifact, 'relgeo-playground', `${label} artifact provenance kind`);
  assert.equal(provenance.sourcePath, 'playground', `${label} artifact provenance source`);
  assert.equal(provenance.sourceRevision, expectedRevision, `${label} artifact provenance child revision`);
  assert.equal(provenance.entrypoint, 'index.html', `${label} artifact provenance entrypoint`);
}

assert.deepEqual(
  Object.keys(assembledProvenance.fileDigests ?? {}).sort(),
  Object.keys(sourceProvenance.fileDigests ?? {}).sort(),
  'assembled provenance must list the same files as the source build',
);

for (const [file, sourceDigest] of Object.entries(sourceProvenance.fileDigests ?? {})) {
  const assembledPath = join(websiteDist, 'playground', file);
  const assembledDigest = await digest(assembledPath);
  assert.equal(
    assembledDigest,
    sourceDigest,
    `assembled file must match source: ${file}`,
  );
  assert.equal(assembledProvenance.fileDigests[file], assembledDigest, `provenance digest must match assembled file: ${file}`);
}

const baseline = JSON.parse(await readFile(join(root, 'docs', 'integration-baseline.json'), 'utf8'));
const baselinePlayground = baseline.submodules?.find((entry) => entry.path === 'playground')?.revision;
assert.match(baselinePlayground ?? '', /^[0-9a-f]{40}$/, 'integration baseline Playground revision');
assert.equal(baselinePlayground, expectedRevision, 'artifact child revision must match integration baseline');
const workflow = await readFile(join(root, 'relgeo.github.io', '.github', 'workflows', 'pages.yml'), 'utf8');
const baselineSpec = baseline.submodules?.find((entry) => entry.path === 'spec')?.revision;
assert.match(baselineSpec ?? '', /^[0-9a-f]{40}$/, 'integration baseline spec revision');
assert.equal(baselineSpec, expectedSpecRevision, 'artifact spec revision must match integration baseline');

function workflowStep(name) {
  const start = workflow.indexOf(`- name: ${name}`);
  assert.notEqual(start, -1, `Pages workflow step exists: ${name}`);
  const next = workflow.indexOf('\n      - name:', start + 1);
  return workflow.slice(start, next === -1 ? undefined : next);
}

const playgroundCheckout = workflowStep('Checkout accepted playground');
const specCheckout = workflowStep('Checkout accepted spec');
const workflowPlayground = playgroundCheckout.match(/ref:\s*\$\{\{\s*(.*?)\s*\}\}/)?.[1];
const workflowSpec = specCheckout.match(/ref:\s*\$\{\{\s*(.*?)\s*\}\}/)?.[1];
assert.equal(
  workflowPlayground,
  'steps.baseline.outputs.playground_revision',
  'Pages workflow must derive the Playground checkout from the accepted baseline',
);
assert.equal(
  workflowSpec,
  'steps.baseline.outputs.spec_revision',
  'Pages workflow must derive the spec checkout from the accepted baseline',
);
assert.match(workflow, /console\.log\(`playground_revision=\$\{revisions\.playground\}`\)/);
assert.match(workflow, /console\.log\(`spec_revision=\$\{revisions\.spec\}`\)/);

console.log(JSON.stringify({
  artifact: 'relgeo-playground',
  sourceRevision: expectedRevision,
  baselineRevision: baselinePlayground,
  workflowRevisionSource: workflowPlayground,
  specRevision: baselineSpec,
  specWorkflowRevisionSource: workflowSpec,
  assets: source.assets,
  assembled: true,
}, null, 2));
