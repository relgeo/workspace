#!/usr/bin/env node
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const fixture = JSON.parse(readFileSync(resolve(root, "fixtures/normalized-arithmetic/resolver-cases.json"), "utf8"));
const { compileRelGeo, resolveGeometry, evaluateExpressionTyped } = await import(pathToFileURL(resolve(root, "core/dist/index.mjs")).href);
let passed = 0;
let failed = 0;
function check(name, fn) {
  try { fn(); passed++; } catch (error) { failed++; console.error(`[FAIL] ${name}`, error.message); }
}
check("structured constants and nested indices", () => {
  const scene = resolveGeometry(fixture.structured.document);
  for (const [key, expected] of Object.entries(fixture.structured.expected)) {
    const actual = scene.values[key];
    if (typeof expected === "number") assert.ok(Math.abs(actual - expected) <= 1e-9 * Math.max(1, Math.abs(expected)), `${key}: ${actual}`);
    else assert.equal(actual, expected, key);
  }
});
for (const test of fixture.components) {
  check(`component ${JSON.stringify(test)}`, () => {
    const defaults = { number: 1, length: "1mm", angle: "90deg", percent: "50%" };
    const isDefault = test.source === "default";
    const document = {
      version: "0.5", scene: { unit: "mm" }, parameters: { base: { type: "length", default: "10mm" } },
      components: { c: { parameters: { n: { type: test.type, default: isDefault ? test.input : defaults[test.type] } },
        objects: { panel: { type: "rect", size: [10, 10] } } } },
      objects: { instance: { type: "component", use: "c", ...(isDefault ? {} : { params: { n: test.input } }) } },
    };
    if (test.valid) assert.doesNotThrow(() => resolveGeometry(document));
    else assert.throws(() => resolveGeometry(document), (error) => error.code === "TYPE_MISMATCH");
  });
}
for (const test of fixture.componentDependencies) {
  check(`component dependencies: ${test.name}`, () => {
    const document = {
      version: "0.5", scene: { unit: "mm" }, constants: test.constants ?? {},
      components: { c: { parameters: test.parameters, objects: { panel: { type: "rect", size: test.size } } } },
      objects: { instance: { type: "component", use: "c", params: test.params ?? {} } },
    };
    if (test.error) {
      assert.throws(() => resolveGeometry(document), (error) => error.code === test.error);
    } else {
      const panel = resolveGeometry(document).objects["instance.panel"];
      assert.deepEqual([panel.width, panel.height], test.expected);
    }
  });
}
for (const targetUnit of fixture.units) for (const test of fixture.comparisons) {
  check(`${targetUnit}: ${test.expression}`, () => {
    const result = evaluateExpressionTyped(test.expression, { scalars: {}, targetUnit });
    assert.equal(result.type, "boolean");
    assert.equal(result.value, test.expected);
  });
}
console.log(`Normalized resolver: ${passed} passed, ${failed} failed`);
if (failed) process.exitCode = 1;

const auditCases = JSON.parse(readFileSync(resolve(root, "fixtures/normalized-arithmetic/resolver-audit-cases.json"), "utf8"));
for (const test of auditCases) {
  check(`audit: ${test.name}`, () => {
    if (test.error) {
      assert.throws(() => resolveGeometry(test.document, test.options ?? {}), error => {
        for (const [key, expected] of Object.entries(test.error)) assert.equal(error[key], expected, key);
        return true;
      });
      return;
    }
    const scene = test.parse
      ? compileRelGeo(JSON.stringify(test.document), test.options ?? {})
      : resolveGeometry(test.document, test.options ?? {});
    for (const [key, expected] of Object.entries(test.expected ?? {})) {
      const actual = scene.values[key];
      if (typeof expected === "number") assert.ok(Math.abs(actual - expected) <= 1e-9 * Math.max(1, Math.abs(expected)), `${key}: ${actual}`);
      else assert.equal(actual, expected, key);
    }
    if (test.componentWidth) {
      const panel = scene.objects["instance.panel"];
      assert.deepEqual([panel.width, panel.height], test.componentWidth);
    }
  });
}
console.log(`Normalized resolver including audit: ${passed} passed, ${failed} failed`);
if (failed) process.exitCode = 1;
