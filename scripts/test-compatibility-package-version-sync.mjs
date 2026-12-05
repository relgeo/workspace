#!/usr/bin/env node

import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const script = path.join(root, 'scripts/sync-compatibility-package-version.mjs');
const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'relgeo-package-version-sync-'));
const matrixPath = path.join(tempRoot, 'docs/compatibility-matrix.json');
const packagePath = path.join(tempRoot, 'renderer-svg/package.json');
fs.mkdirSync(path.dirname(matrixPath), { recursive: true });
fs.mkdirSync(path.dirname(packagePath), { recursive: true });
const matrix = {
  compatibilityLine: '0.5',
  packages: [{ path: 'renderer-svg', name: '@relgeo/renderer-svg', version: '0.5.2' }],
  consumers: [{ path: 'playground', name: 'relgeo-playground' }],
};
function writePackage(version) {
  fs.writeFileSync(packagePath, `${JSON.stringify({ name: '@relgeo/renderer-svg', version }, null, 2)}\n`);
}
function readMatrix() {
  return JSON.parse(fs.readFileSync(matrixPath, 'utf8'));
}
function run(repositoryPath = 'renderer-svg') {
  return spawnSync(process.execPath, [script, `--root=${tempRoot}`, `--path=${repositoryPath}`], {
    encoding: 'utf8',
  });
}

fs.writeFileSync(matrixPath, `${JSON.stringify(matrix, null, 2)}\n`);
writePackage('0.5.3');
let result = run();
assert.equal(result.status, 0, result.stderr || result.stdout);
assert.equal(readMatrix().packages[0].version, '0.5.3');

const afterUpdate = fs.readFileSync(matrixPath, 'utf8');
result = run();
assert.equal(result.status, 0, result.stderr || result.stdout);
assert.equal(fs.readFileSync(matrixPath, 'utf8'), afterUpdate, 'same package version is idempotent');

writePackage('0.6.0');
result = run();
assert.notEqual(result.status, 0, 'a package outside the active line is rejected');
assert.equal(readMatrix().packages[0].version, '0.5.3', 'rejected candidates do not write the matrix');

writePackage('0.5.1');
result = run();
assert.notEqual(result.status, 0, 'an older package version is rejected');
assert.equal(readMatrix().packages[0].version, '0.5.3', 'downgrades do not write the matrix');

result = run('playground');
assert.equal(result.status, 0, result.stderr || result.stdout);
assert.match(result.stdout, /not a publishable compatibility-matrix package/);

console.log('Compatibility package-version sync tests passed: patch update, idempotency, line guard, downgrade guard, and non-package no-op.');
fs.rmSync(tempRoot, { recursive: true, force: true });
