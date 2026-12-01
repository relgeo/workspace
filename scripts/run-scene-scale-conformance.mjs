#!/usr/bin/env node

import { readFile, writeFile, mkdir } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { spawnSync } from "node:child_process";

const root = resolve(fileURLToPath(new URL("..", import.meta.url)));
const fixtureRoot = resolve(root, "fixtures/scene-scale");
const manifestPath = resolve(fixtureRoot, "manifest.json");
const reportPath = resolve(root, "docs/evidence/scene-scale-conformance-report.json");
const manifest = JSON.parse(await readFile(manifestPath, "utf8"));
const core = await import(pathToFileURL(resolve(root, "core/dist/index.mjs")).href);
const renderer = await import(pathToFileURL(resolve(root, "renderer-svg/dist/index.mjs")).href);
const languageService = await import(pathToFileURL(resolve(root, "language-service/dist/index.mjs")).href);
const results = [];

function record(id, surface, passed, detail) {
  results.push({ id, surface, status: passed ? "passed" : "failed", detail });
  if (!passed) console.error(`[FAIL] ${id} ${surface}: ${detail}`);
}

function closeEnough(actual, expected, tolerance = 1e-6) {
  return typeof actual === "number" && Math.abs(actual - expected) <= tolerance;
}

function expectArray(actual, expected, label) {
  return Array.isArray(actual) && actual.length === expected.length && actual.every((value, index) => closeEnough(value, expected[index]));
}

function parseViewBox(svg) {
  const match = svg.match(/viewBox="0 0 ([^ ]+) ([^"]+)"/);
  return match ? [Number(match[1]), Number(match[2])] : null;
}

function cliArgs(fixturePath, fixture, format = "json") {
  return [
    "cli/bin/relgeo.js", "compile", fixturePath, "--format", format,
    ...(fixture.viewId ? ["--view", fixture.viewId] : []),
  ];
}

function runCli(fixturePath, fixture, format = "json") {
  return spawnSync(process.execPath, cliArgs(fixturePath, fixture, format), {
    cwd: root,
    encoding: "utf8",
    env: { ...process.env, CI: "1" },
  });
}

function expectedDiagnostic(error, expected) {
  return error && error.code === expected.code && (expected.path === undefined || error.path === expected.path);
}

for (const fixture of manifest.cases) {
  const fixturePath = resolve(fixtureRoot, fixture.file);
  const source = await readFile(fixturePath, "utf8");

  if (fixture.kind === "negative") {
    let error;
    try {
      core.parseRelGeo(source, { mode: "validate" });
    } catch (candidate) {
      error = candidate;
    }
    record(fixture.id, "core diagnostic", expectedDiagnostic(error, fixture.expectedDiagnostic), `${error?.code ?? "no error"} ${error?.path ?? ""}`.trim());

    const diagnostics = new languageService.RelGeoLanguageService().getDiagnostics(source);
    const matching = diagnostics.find((diagnostic) => diagnostic.code === fixture.expectedDiagnostic.code && diagnostic.path === fixture.expectedDiagnostic.path);
    record(fixture.id, "language-service diagnostic", Boolean(matching), matching ? `${matching.code} ${matching.path}` : "expected diagnostic not found");

    const cli = runCli(fixturePath, fixture);
    record(fixture.id, "CLI diagnostic", cli.status !== 0 && `${cli.stdout}\n${cli.stderr}`.includes(fixture.expectedDiagnostic.code), `${cli.status}: ${(cli.stdout || cli.stderr).trim().split("\n").at(-1) ?? "no output"}`);
    continue;
  }

  if (fixture.kind === "renderer-negative") {
    const scene = core.resolveGeometry(core.parseRelGeo(source));
    let error;
    try {
      renderer.renderToSVG(scene, fixture.renderOptions);
    } catch (candidate) {
      error = candidate;
    }
    record(fixture.id, "renderer diagnostic", error?.code === fixture.expectedDiagnostic.code, error?.code ?? "no error");
    continue;
  }

  const document = core.parseRelGeo(source, { mode: "validate" });
  const scene = core.resolveGeometry(document);
  const expected = fixture.expected;
  const expectedScale = expected.scale;
  record(fixture.id, "core scale metadata", closeEnough(scene.scaleFactor, expectedScale), `scaleFactor=${scene.scaleFactor}`);
  if (expected.worldBBox) {
    record(fixture.id, "world-space geometry", expectArray([scene.bbox.x, scene.bbox.y, scene.bbox.width, scene.bbox.height], expected.worldBBox), JSON.stringify(scene.bbox));
  }
  if (expected.alignment) record(fixture.id, "alignment metadata", scene.alignment === expected.alignment, scene.alignment ?? "undefined");
  if (expected.origin) record(fixture.id, "origin metadata", scene.origin === expected.origin, scene.origin ?? "undefined");
  if (expected.orientation) record(fixture.id, "orientation metadata", scene.orientation === expected.orientation, scene.orientation ?? "undefined");

  const renderOptions = fixture.renderOptions ?? {};
  const svg = renderer.renderToSVG(scene, renderOptions);
  const frame = parseViewBox(svg);
  if (expected.frame) record(fixture.id, "renderer frame", Boolean(frame) && expectArray(frame, expected.frame, "frame"), frame ? JSON.stringify(frame) : "missing viewBox");
  if (expected.overflow !== undefined) record(fixture.id, "renderer overflow", (svg.includes('overflow="visible"')) === expected.overflow, svg.includes('overflow="visible"') ? "visible" : "default");
  if (expected.transform) record(fixture.id, "renderer transform", svg.includes(`transform="${expected.transform}"`), expected.transform);
  if (expected.fontSize) {
    const readableFont = new RegExp(`font-size="${expected.fontSize}(?:px)?"`).test(svg);
    record(fixture.id, "readable text/annotation", readableFont, `font-size=${expected.fontSize}`);
  }

  const cli = runCli(fixturePath, fixture, fixture.viewId ? "svg" : "json");
  if (!fixture.viewId) {
    let cliScene;
    try {
      cliScene = JSON.parse(cli.stdout);
    } catch {
      cliScene = null;
    }
    const replay = cliScene ? core.compareResolvedSceneReplay(core.projectResolvedScene(scene), cliScene) : { equal: false };
    record(fixture.id, "CLI semantic replay", cli.status === 0 && replay.equal, cli.status === 0 ? "semantic replay equal" : `${cli.status}: ${cli.stderr.trim()}`);
  } else {
    record(fixture.id, "CLI explicit-view export", cli.status === 0 && cli.stdout.startsWith("<svg"), cli.status === 0 ? "SVG export succeeded" : `${cli.status}: ${cli.stderr.trim()}`);
  }

  if (fixture.id === "view-scale-independent") {
    const selectedScene = core.resolveGeometry(document, { viewId: fixture.viewId });
    const selectedSvg = renderer.renderToSVG(selectedScene, { viewId: fixture.viewId });
    const fallbackSvg = renderer.renderToSVG(scene, { viewId: "missing" });
    record(fixture.id, "matching view scale", selectedSvg.includes("scale(2)") && !selectedSvg.includes("scale(0.25)"), "view scale is independent");
    record(fixture.id, "whole-scene fallback scale", fallbackSvg.includes("scale(0.25)"), "fallback uses scene scale");
    record(fixture.id, "CLI view export", runCli(fixturePath, fixture, "svg").status === 0, "explicit view compile succeeds");
  }
}

const summary = {
  schemaVersion: manifest.schemaVersion,
  contract: manifest.contract,
  compatibilityLine: manifest.compatibilityLine,
  policyRevision: manifest.policyRevision,
  fixtures: manifest.cases.length,
  checks: results.length,
  passed: results.filter((result) => result.status === "passed").length,
  failed: results.filter((result) => result.status === "failed").length,
  results,
};
await mkdir(resolve(root, "docs/evidence"), { recursive: true });
await writeFile(reportPath, `${JSON.stringify(summary, null, 2)}\n`, "utf8");
console.log(`Scene-scale conformance (${summary.compatibilityLine})`);
console.log(`summary: ${summary.passed} passed, ${summary.failed} failed across ${summary.fixtures} fixtures`);
console.log(`report: ${reportPath.slice(root.length + 1)}`);
process.exitCode = summary.failed > 0 ? 1 : 0;
