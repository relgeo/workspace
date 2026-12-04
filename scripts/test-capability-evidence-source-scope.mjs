import assert from "node:assert/strict";
import { isAllowedCapabilityProposalSource } from "./capability-evidence-source-scope.mjs";

assert.equal(isAllowedCapabilityProposalSource([
  { status: "A", path: "docs/evidence/ledger/pages-deployment-123.json" },
]), true);
assert.equal(isAllowedCapabilityProposalSource([
  { status: "M", path: "playground" },
  { status: "M", path: "docs/integration-baseline.json" },
]), true);
assert.equal(isAllowedCapabilityProposalSource([
  { status: "M", path: "relgeo.github.io" },
  { status: "M", path: "docs/compatibility-matrix.json" },
]), true);
assert.equal(isAllowedCapabilityProposalSource([
  { status: "M", path: "docs/capability-map/cross-repository/evidence-bindings.json" },
]), false);
assert.equal(isAllowedCapabilityProposalSource([
  { status: "A", path: "docs/evidence/ledger/schema-v4.json" },
]), false);
assert.equal(isAllowedCapabilityProposalSource([
  { status: "D", path: "docs/evidence/ledger/pages-deployment-old.json" },
]), false);
assert.equal(isAllowedCapabilityProposalSource([
  { status: "M", path: "playground" },
  { status: "M", path: "scripts/generator.mjs" },
]), false);
assert.equal(isAllowedCapabilityProposalSource([]), false);

console.log("Capability proposal source scope: 8 cases passed.");
