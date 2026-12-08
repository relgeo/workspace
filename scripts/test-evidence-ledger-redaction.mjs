#!/usr/bin/env node

import assert from "node:assert/strict";
import { findCredentialLikeText } from "./evidence-ledger-redaction.mjs";

const secrets = [
  "-----BEGIN PRIVATE KEY-----",
  `ghp_${"a".repeat(32)}`,
  `github_pat_${"a".repeat(30)}`,
  `npm_${"a".repeat(36)}`,
  `xoxb-${"a".repeat(20)}`,
  `glpat-${"a".repeat(24)}`,
  `AKIA${"A".repeat(16)}`,
  `ASIA${"A".repeat(16)}`,
  `AIza${"a".repeat(35)}`,
  `Bearer ${"a".repeat(32)}`,
  "https://example.test/run?access_token=superSecretValue123",
  "https://agent:superSecretPassword@example.test/run",
];

for (const secret of secrets) {
  assert.equal(findCredentialLikeText({ source: { runUrl: secret } }), "record.source.runUrl", `must flag ${secret.slice(0, 12)}`);
}

assert.equal(findCredentialLikeText({
  source: { runUrl: "https://github.com/relgeo/workspace/actions/runs/12345" },
  digest: `sha256:${"a".repeat(64)}`,
  headSha: "a".repeat(40),
  claimLimit: "Does not prove whether a package token was used by the workflow.",
}), null, "public run URLs, hashes, and prose about tokens must remain valid");

console.log(`Evidence ledger redaction tests passed (${secrets.length} known credential patterns; benign evidence values allowed).`);
