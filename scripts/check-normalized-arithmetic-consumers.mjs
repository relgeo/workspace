#!/usr/bin/env node
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const fixture = "fixtures/normalized-arithmetic/scene.yaml";
const compile = (...args) => execFileSync(process.execPath, ["cli/bin/relgeo.js", "compile", fixture, ...args], {
  cwd: root, encoding: "utf8",
});
const close = (actual, expected) => assert.ok(Math.abs(actual - expected) <= 1e-9 * Math.max(1, Math.abs(expected)),
  `${actual} differs from ${expected}`);

for (const [args, unit, factor] of [[[], "px", 96 / 25.4], [["--unit", "mm"], "mm", 1]]) {
  const scene = JSON.parse(compile(...args));
  assert.equal(scene.unit, unit);
  close(scene.values.halfWidth, 5400 * factor);
  close(scene.values.areaValue, 95040000 * factor * factor);
  close(scene.objects.panel.width, 5400 * factor);
  const svg = compile(...args, "--format", "svg");
  assert.match(svg, /<svg\b/);
  assert.match(svg, /id="panel"/);
}
console.log("Normalized arithmetic CLI and SVG: 2 unit modes passed");
