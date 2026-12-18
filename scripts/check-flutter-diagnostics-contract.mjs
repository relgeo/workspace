#!/usr/bin/env node

import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve(new URL("..", import.meta.url).pathname);
const manifest = JSON.parse(
  readFileSync(resolve(root, "fixtures/manifest.json"), "utf8"),
);
const contract = JSON.parse(
  readFileSync(resolve(root, "fixtures/diagnostics/flutter-import-contract.json"), "utf8"),
);
const failures = [];

function check(condition, message) {
  if (!condition) failures.push(message);
}

const contractMeta = manifest.flutterImportDiagnosticContract;
check(contractMeta?.path === "diagnostics/flutter-import-contract.json", "manifest diagnostic contract path is not canonical");
check(contract.schema === "relgeo.flutter-import-diagnostics", "diagnostic contract schema is invalid");
check(contract.schemaVersion === 1, "diagnostic contract schema version is invalid");
check(contract.compatibilityLine === manifest.compatibilityLine, "diagnostic contract compatibility line drifted");
check(contract.contractRevision === "mcp-contract-2026-11-12-r2", "diagnostic contract revision is not current");
check(contractMeta?.contractRevision === contract.contractRevision, "manifest and diagnostic contract revisions differ");
check(contract.provenance?.source === "spec", "diagnostic contract provenance is not normative spec provenance");
check(typeof contract.provenance?.revision === "string" && contract.provenance.revision.length > 0, "diagnostic contract provenance revision is missing");

const cases = contract.cases ?? [];
const caseIds = cases.map((item) => item.id);
check(cases.length === 11, "diagnostic contract must contain eleven boundary cases");
check(new Set(caseIds).size === caseIds.length, "diagnostic contract case IDs are duplicated");
for (const item of cases) {
  check(typeof item.id === "string" && item.id.length > 0, "diagnostic contract case has no ID");
  if (item.fixture) {
    check(
      manifest.fixtures.some((fixture) => fixture.path === item.fixture),
      `${item.id}: fixture is not listed in the canonical manifest`,
    );
  }
  for (const field of ["code", "phase", "path", "origin"]) {
    check(typeof item.expected?.[field] === "string", `${item.id}: expected ${field} is missing`);
  }
}

for (const fixtureId of [
  "v05-boolean-intersection-candidate",
  "v05-evaluator-units-candidate",
]) {
  const fixture = manifest.fixtures.find((item) => item.id === fixtureId);
  check(fixture?.status === "active", `${fixtureId}: promotion status is not active`);
  check(fixture?.surfaces?.includes("flutter"), `${fixtureId}: Flutter is not a promoted surface`);
}
const collectionFixture = manifest.fixtures.find(
  (item) => item.id === "v05-collection-boolean-contract",
);
check(collectionFixture?.status === "active", "fixture 24 must remain an active workspace fixture");
const defaultMultiFixture = manifest.fixtures.find(
  (item) => item.id === "v05-boolean-default-multi",
);
check(defaultMultiFixture?.status === "active", "Boolean default multi fixture must be active");
check(defaultMultiFixture?.surfaces?.includes("flutter"), "Boolean default multi is not promoted to Flutter");
check(!collectionFixture?.surfaces?.includes("flutter"), "fixture 24 must stay outside the Flutter Boolean-only conformance surface");
const curvedBooleanFixture = manifest.fixtures.find(
  (item) => item.id === "v05-boolean-curved-operands",
);
check(curvedBooleanFixture?.status === "active", "Boolean curved-operand fixture must be active");
check(curvedBooleanFixture?.surfaces?.includes("flutter"), "Boolean curved-operand fixture is not promoted to Flutter");
const arcCubicBooleanFixture = manifest.fixtures.find(
  (item) => item.id === "v05-boolean-arc-and-cubic-paths",
);
check(arcCubicBooleanFixture?.status === "active", "Boolean arc/cubic path fixture must be active");
check(arcCubicBooleanFixture?.surfaces?.includes("flutter"), "Boolean arc/cubic path fixture is not promoted to Flutter");
const pickRangeFixture = manifest.fixtures.find(
  (item) => item.id === "v05-runtime-boolean-pick-out-of-range",
);
check(pickRangeFixture?.status === "runtime-error", "Boolean pick-range fixture must remain a runtime error");
check(pickRangeFixture?.surfaces?.includes("flutter"), "Boolean pick-range fixture is not covered by Flutter diagnostics");
const invalidPickFixture = manifest.fixtures.find(
  (item) => item.id === "v05-runtime-boolean-pick-invalid",
);
check(invalidPickFixture?.status === "runtime-error", "Boolean invalid-pick fixture must remain a runtime error");
check(invalidPickFixture?.surfaces?.includes("flutter"), "Boolean invalid-pick fixture is not covered by Flutter diagnostics");
for (const fixtureId of [
  "v05-runtime-boolean-hole-outside",
  "v05-runtime-boolean-hole-overlap",
  "v05-runtime-boolean-degenerate-ring",
  "v05-runtime-boolean-self-intersecting-closed-shape",
  "v05-runtime-boolean-self-intersecting-hole",
]) {
  const fixture = manifest.fixtures.find((item) => item.id === fixtureId);
  check(fixture?.status === "runtime-error", `${fixtureId}: topology-invalid hole remains a runtime error`);
  check(fixture?.surfaces?.includes("flutter"), `${fixtureId}: Flutter does not cover its diagnostic projection`);
}

if (failures.length > 0) {
  for (const failure of failures) console.error(`[FAIL] ${failure}`);
  process.exit(1);
}

console.log("Flutter diagnostics contract evidence check passed: schema, provenance, cases, and promotion boundaries are joined.");
console.log("Flutter fixture coverage: Boolean fixtures 34–53 plus existing boundaries 15–16");
console.log(`contract revision: ${contract.contractRevision}`);
