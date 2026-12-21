#!/usr/bin/env node
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { compileRelGeo } from "../core/dist/index.mjs";
import { renderToSVG } from "../renderer-svg/dist/index.mjs";

const cases = JSON.parse(readFileSync(new URL("../fixtures/path-join-point/cases.json", import.meta.url), "utf8"));
let passed = 0;
let failed = 0;
function check(name, fn) {
  try { fn(); passed++; }
  catch (error) { failed++; console.error(`[FAIL] ${name}: ${error.message}`); }
}
for (const test of cases.joins) {
  check(test.name, () => {
    const compile = () => compileRelGeo(JSON.stringify(test.document));
    if (test.error) {
      assert.throws(compile, error => error.code === test.error);
      return;
    }
    const scene = compile();
    const path = scene.objects.outline;
    assert.deepEqual(path.segments.map(s => s.type), test.types);
    const first = path.segments[0], last = path.segments.at(-1);
    const near = (actual, expected) => assert.ok(Math.abs(actual - expected) <= 1e-6, `${actual} != ${expected}`);
    near(first.x1, test.start[0]); near(first.y1, test.start[1]);
    near(last.x2, test.end[0]); near(last.y2, test.end[1]);
    if (test.arc) {
      assert.equal(first.sweep, test.arc.sweep);
      assert.equal(first.largeArc, test.arc.largeArc);
    }
    if (test.length !== undefined) near(scene.values.n, test.length);
    if (test.area !== undefined) near(scene.values.n, test.area);
  });
}
for (const test of cases.points) {
  check(`point ${test.shape}`, () => {
    const scene = compileRelGeo(JSON.stringify({
      version: "0.5", scene: { unit: "mm" },
      objects: { mark: { type: "point", at: [5, 5], pointShape: test.shape, color: test.color, meta: { visible: true } } },
    }));
    const meta = scene.objects.mark.meta;
    assert.equal(meta.pointShape, test.shape);
    assert.equal(meta.color, test.color);
    assert.equal(meta[test.shape === "dot" ? "fill" : "stroke"], test.color);
    const svg = renderToSVG(scene);
    const mark = svg.match(/<[^>]+\bid="mark"[^>]*>/)?.[0];
    assert.ok(mark, "missing point in SVG");
    assert.ok(mark.includes(test.color), `missing authored color in ${mark}`);
  });
}
console.log(`Path join and point attributes: ${passed} passed, ${failed} failed`);
if (failed) process.exitCode = 1;
