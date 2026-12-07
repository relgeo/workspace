#!/usr/bin/env node

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const rootArg = process.argv.find((arg) => arg.startsWith('--root='));
const pathArg = process.argv.find((arg) => arg.startsWith('--path='));
const root = path.resolve(rootArg?.slice('--root='.length) || scriptRoot);
const repositoryPath = pathArg?.slice('--path='.length)?.trim();

if (!repositoryPath || repositoryPath.startsWith('/') || repositoryPath.split('/').includes('..')) {
  console.error('Usage: node scripts/sync-compatibility-package-version.mjs --path=SUBMODULE_PATH [--root=WORKSPACE]');
  process.exit(2);
}

const matrixPath = path.join(root, 'docs/compatibility-matrix.json');
const packagePath = path.join(root, repositoryPath, 'package.json');
const matrix = JSON.parse(fs.readFileSync(matrixPath, 'utf8'));
const entry = matrix.packages?.find((candidate) => candidate.path === repositoryPath);

if (!entry) {
  console.log(`[SKIP] ${repositoryPath}: not a publishable compatibility-matrix package`);
  process.exit(0);
}

if (!fs.existsSync(packagePath)) {
  throw new Error(`${repositoryPath}: matrix package has no package.json`);
}

const packageJson = JSON.parse(fs.readFileSync(packagePath, 'utf8'));
if (packageJson.name !== entry.name) {
  throw new Error(`${repositoryPath}: package name ${packageJson.name ?? '<missing>'} does not match matrix name ${entry.name}`);
}
const candidateVersion = packageJson.version;
const semver = /^(\d+)\.(\d+)\.(\d+)$/;
const candidateMatch = candidateVersion?.match(semver);
const currentMatch = entry.version?.match(semver);
if (!candidateMatch || !currentMatch) {
  throw new Error(`${repositoryPath}: package and matrix versions must be stable semantic versions`);
}
const compatibilityLine = matrix.compatibilityLine;
if (`${candidateMatch[1]}.${candidateMatch[2]}` !== compatibilityLine) {
  throw new Error(`${repositoryPath}: ${candidateVersion} is outside compatibility line ${compatibilityLine}`);
}
const candidateTuple = candidateMatch.slice(1).map(Number);
const currentTuple = currentMatch.slice(1).map(Number);
const isOlder = candidateTuple.some((part, index) => {
  for (let before = 0; before < index; before += 1) {
    if (candidateTuple[before] !== currentTuple[before]) return false;
  }
  return part < currentTuple[index];
});
if (isOlder) {
  throw new Error(`${repositoryPath}: refusing to downgrade matrix ${entry.version} to ${candidateVersion}`);
}

if (entry.version === candidateVersion) {
  console.log(`[PASS] ${repositoryPath}: compatibility matrix already records ${candidateVersion}`);
  process.exit(0);
}

entry.version = candidateVersion;
fs.writeFileSync(matrixPath, `${JSON.stringify(matrix, null, 2)}\n`);
console.log(`[PASS] ${repositoryPath}: compatibility matrix package version updated to ${candidateVersion}`);
