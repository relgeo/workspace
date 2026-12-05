#!/usr/bin/env node

import assert from "node:assert/strict";
import { findSupersedesCycles } from "./evidence-ledger-supersedes.mjs";

const ids = {
  a: "sha256:" + "a".repeat(64),
  b: "sha256:" + "b".repeat(64),
  c: "sha256:" + "c".repeat(64),
  d: "sha256:" + "d".repeat(64),
};
const record = (proofId, supersedes = null) => ({ proofId, supersedes });

assert.deepEqual(findSupersedesCycles([]), []);
assert.deepEqual(findSupersedesCycles([
  record(ids.a, ids.b),
  record(ids.b, ids.c),
  record(ids.c),
]), []);
assert.deepEqual(findSupersedesCycles([record(ids.a, ids.a)]), [[ids.a, ids.a]]);
assert.deepEqual(findSupersedesCycles([
  record(ids.a, ids.b),
  record(ids.b, ids.a),
]), [[ids.a, ids.b, ids.a]]);
assert.deepEqual(findSupersedesCycles([
  record(ids.d, ids.a),
  record(ids.a, ids.b),
  record(ids.b, ids.a),
]), [[ids.a, ids.b, ids.a]]);

console.log("Evidence ledger supersedes cycle tests passed.");
