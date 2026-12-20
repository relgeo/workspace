#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = resolve(fileURLToPath(new URL("..", import.meta.url)));
const fixture = JSON.parse(readFileSync(resolve(root, "fixtures/expression-functions/cases.json"), "utf8"));
const { resolveGeometry, evaluateExpressionTyped } = await import(pathToFileURL(resolve(root, "core/dist/index.mjs")).href);
const spec = readFileSync(resolve(root, "spec/id/syntax/12-expressions.md"), "utf8")
  .split("## 12.2 Built-in Functions")[1].split("## 12.3")[0];
const names = new Set([...spec.matchAll(/\b([A-Za-z][A-Za-z0-9]*)\(/g)].map(m => m[1]));
const covered = new Set(fixture.cases.map(c => c.function).filter(Boolean));
let failures = 0;
function inventoryDifferences(expected, actual) {
  return [...new Set([...expected, ...actual])].filter(name => expected.has(name) !== actual.has(name));
}
function compareInventory(label, actual) {
  for (const name of inventoryDifferences(names, actual)) {
    console.error(`[FAIL] ${label}: ${name} spec=${names.has(name)} actual=${actual.has(name)}`);
    failures++;
  }
}
// Verify that both removals and additions are detected without modifying files.
const mutated = new Set(names);
const removed = names.values().next().value;
mutated.delete(removed);
mutated.add("__unexpectedFunction");
const detected = inventoryDifferences(names, mutated);
if (!detected.includes(removed) || !detected.includes("__unexpectedFunction")) {
  console.error("[FAIL] Inventory mutation check");
  failures++;
}
const read = path => readFileSync(resolve(root, path), "utf8");
const extract = (source, pattern) => new Set([...source.matchAll(pattern)].map(m => m[1]));
const audit = read("docs/audits/21-expression-functions.md").split("## Matriks")[1].split("## Temuan")[0];
compareInventory("audit matrix", extract(audit, /^\| `([A-Za-z][A-Za-z0-9]*)` \|/gm));
compareInventory("fixtures", covered);
const coreRegistry = read("core/src/constants.ts").split("export const RESERVED_KEYWORDS")[0];
compareInventory("Core graph", extract(coreRegistry, /"([A-Za-z][A-Za-z0-9]*)"/g));
const dartGraph = read("flutter/lib/src/core/graph.dart").split("class CircularDependencyException")[0];
compareInventory("Flutter graph", extract(dartGraph, /"([A-Za-z][A-Za-z0-9]*)"/g));
const tsArity = read("core/src/expression-contract.ts").split("const arities:")[1].split("export function checkFunctionArity")[0];
compareInventory("Core arity", extract(tsArity, /\b([A-Za-z][A-Za-z0-9]*):\s*\[/g));
const dartArity = read("flutter/lib/src/core/expression_contract.dart").split("const _arities")[1].split("void checkFunctionArity")[0];
compareInventory("Flutter arity", extract(dartArity, /'([A-Za-z][A-Za-z0-9]*)':\s*\(/g));
const completions = read("language-service/src/completions.ts").split("export const GEOMETRY_FUNCTIONS")[1].split("/** Intersection selectors")[0];
compareInventory("Language service", extract(completions, /label: '([A-Za-z][A-Za-z0-9]*)'/g));
function equal(actual, expected, tolerance = 1e-9) {
  if (typeof expected === "number") return typeof actual === "number" &&
    Number.isFinite(actual) && Math.abs(actual - expected) <= tolerance * Math.max(1, Math.abs(expected));
  if (expected && typeof expected === "object") return actual && typeof actual === "object" &&
    Object.keys(expected).every(k => equal(actual[k], expected[k], tolerance));
  return actual === expected;
}
for (const test of fixture.cases) {
  try {
    const scene = resolveGeometry({ ...fixture.document, derived: { ...fixture.document.derived, result: test.expression } }, test.options ?? {});
    if (test.error || !equal(scene.values.result, test.expected, test.tolerance)) {
      console.error(`[FAIL] ${test.expression}: ${JSON.stringify(scene.values.result)} expected ${JSON.stringify(test.error ?? test.expected)}`);
      failures++;
    }
    if (test.type) {
      const typed = evaluateExpressionTyped(test.expression, {
        scalars: scene.values, objects: scene.objects, targetUnit: "px",
      });
      if (typed.type !== test.type) {
        console.error(`[FAIL] ${test.expression}: type ${typed.type}, expected ${test.type}`);
        failures++;
      }
    }
  } catch (error) {
    const code = error?.code ?? String(error).match(/\b[A-Z][A-Z_]{3,}\b/)?.[0];
    if (!test.error || code !== test.error) {
      console.error(`[FAIL] ${test.expression}: ${code} ${error}`);
      failures++;
    }
  }
}
console.log(`Expression contract: ${names.size} functions, ${fixture.cases.length} cases, ${failures} failures`);
if (failures) process.exitCode = 1;
