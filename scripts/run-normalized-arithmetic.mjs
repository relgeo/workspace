#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const fixture = JSON.parse(readFileSync(resolve(root, "fixtures/normalized-arithmetic/cases.json"), "utf8"));
const { resolveGeometry, evaluateExpressionTyped } = await import(pathToFileURL(resolve(root, "core/dist/index.mjs")).href);
let failures = 0;
for (const test of fixture.cases) {
  const unit = test.unit ?? fixture.document.scene.unit;
  const targetUnit = test.targetUnit ?? unit;
  const doc = { ...fixture.document, scene: { ...fixture.document.scene, unit } };
  try {
    const scene = resolveGeometry(doc, { targetUnit: test.targetUnit, profile: test.profile, overrides: test.overrides });
    const result = evaluateExpressionTyped(test.expression, {
      scalars: scene.values, objects: scene.objects, targetUnit,
    });
    if (test.error || result.type !== test.type || typeof result.value !== "number" ||
      !Number.isFinite(result.value) || Math.abs(result.value - test.expected) > 1e-9 * Math.max(1, Math.abs(test.expected))) {
      console.error("[FAIL]", JSON.stringify(test), JSON.stringify(result));
      failures++;
    }
  } catch (error) {
    if (!test.error) { console.error("[FAIL]", test.expression, error); failures++; }
  }
}
console.log("Normalized arithmetic:", fixture.cases.length, "cases,", failures, "failures");
if (failures) process.exitCode = 1;
