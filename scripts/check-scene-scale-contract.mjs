#!/usr/bin/env node

import { readFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(fileURLToPath(new URL("..", import.meta.url)));
const sceneSpecPath = join(root, "spec/id/core/03-scene.md");
const viewsSpecPath = join(root, "spec/id/presentation/25-views-sheets.md");
const matrixPath = join(root, "docs/compatibility-matrix.json");
const decisionPath = join(root, "docs/decisions/11-global-scene-scale-compatibility.md");
const fixturePath = join(root, "fixtures/diagnostics/scene-scale-contract.json");
const [sceneSpec, viewsSpec, matrixSource, decision, fixtureSource] = await Promise.all([
  readFile(sceneSpecPath, "utf8"),
  readFile(viewsSpecPath, "utf8"),
  readFile(matrixPath, "utf8"),
  readFile(decisionPath, "utf8"),
  readFile(fixturePath, "utf8"),
]);
const matrix = JSON.parse(matrixSource);
const fixture = JSON.parse(fixtureSource);
const failures = [];

function check(condition, message) {
  if (condition) console.log(`[PASS] ${message}`);
  else {
    failures.push(message);
    console.log(`[FAIL] ${message}`);
  }
}

const policyRevision = "g8-scene-scale-2026-12-01-r1";
const requiredSceneFields = ["scale", "width", "height", "autoSize", "padding", "alignment"];
const requiredDiagnostics = [
  "INVALID_SCENE_SCALE",
  "INVALID_SCENE_DIMENSION",
  "SCENE_AUTOSIZE_CONSTRAINT",
  "INVALID_SCENE_ALIGNMENT",
];

check(matrix.compatibilityLine === "0.5", "scene-scale contract remains on compatibility line 0.5");
check(matrix.policy?.policyRevision === policyRevision, "matrix records the exact G8 policy revision");
check(matrix.activeContractChange?.classification === "patch-compatible", "matrix classifies the additive contract as patch-compatible");
check(decision.includes(policyRevision), "decision record names the exact G8 policy revision");
check(requiredSceneFields.every((field) => sceneSpec.includes(`\n${field}`)), "normative scene spec lists every scene-scale field");
check(sceneSpec.includes("default adalah `1:1`") && sceneSpec.includes("world-space"), "scene spec defines the 1:1 default and presentation/world-space boundary");
check(sceneSpec.includes("finite serta positif"), "scene spec requires a positive finite scale factor");
check(requiredDiagnostics.every((code) => sceneSpec.includes(`\`${code}\``) && viewsSpec.includes(`\`${code}\``)), "scene and view specs register every diagnostic code");
check(viewsSpec.includes("hilang") && viewsSpec.includes("tidak cocok"), "view spec defines missing and unmatched view fallback");
check(viewsSpec.includes("tidak" ) && viewsSpec.includes("dikalikan lagi"), "view spec forbids double-scaling");
check(viewsSpec.includes("Sheet tanpa item `views` bukan mode whole-scene"), "view spec keeps sheets without views outside this contract");
check(fixture.schemaVersion === 1 && fixture.policyRevision === policyRevision, "diagnostic fixture is pinned to the policy revision");
check(Array.isArray(fixture.cases) && fixture.cases.length === 9, "diagnostic fixture contains the complete scene-scale case set");
for (const testCase of fixture.cases) {
  check(typeof testCase.id === "string" && Array.isArray(testCase.expectedDiagnosticCodes), `${testCase.id}: diagnostic case is structured`);
}
check(fixture.cases.some((testCase) => testCase.id === "matching-view-scale-is-independent" && testCase.sceneScaleMustBeMultiplied === false), "fixture pins matching-view no-double-scaling");
check(fixture.cases.some((testCase) => testCase.id === "missing-view-falls-back-to-whole-scene" && testCase.expectedScaleSource === "scene.scale"), "fixture pins unmatched-view whole-scene fallback");
check(fixture.cases.some((testCase) => testCase.id === "sheet-without-view-is-out-of-scope" && testCase.expectedMode === "out-of-scope"), "fixture pins sheet-without-view non-goal");

if (failures.length > 0) {
  console.error(`\nScene-scale contract checks failed (${failures.length}).`);
  process.exitCode = 1;
} else {
  console.log("\nScene-scale contract checks passed.");
}
