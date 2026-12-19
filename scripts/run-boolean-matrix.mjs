#!/usr/bin/env node

import { readFileSync, writeFileSync, mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { collectDiagnostics, compileRelGeo, resolveGeometry, toDiagnostic } from "../core/dist/index.mjs";
import { normalizeClosedShape, signedRingArea } from "../geometry/dist/index.mjs";
import { RelGeoLanguageService } from "../language-service/dist/index.mjs";
import { projectSVGSemanticScene, renderToSVG } from "../renderer-svg/dist/index.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const fixtureDir = resolve(root, "fixtures/boolean-matrix");
const families = ["rect", "circle", "ellipse", "polygon", "path"];
const operations = ["union", "intersect", "subtract", "xor"];

function shape(family, x, scale, withHole = false) {
  const point = (a, b) => [x + a * scale, b * scale];
  let object;
  switch (family) {
    case "rect":
      object = { type: "rect", size: [20 * scale, 20 * scale], place: { topLeft: point(-10, -10) } };
      break;
    case "circle":
      object = { type: "circle", center: point(0, 0), radius: 10 * scale };
      break;
    case "ellipse":
      object = { type: "ellipse", center: point(0, 0), rx: 10 * scale, ry: 8 * scale };
      break;
    case "polygon":
      object = { type: "polygon", points: [point(-10, 0), point(-6, -8), point(6, -8), point(10, 0), point(6, 8), point(-6, 8)] };
      break;
    case "path":
      object = {
        type: "path", closed: true,
        segments: [
          { quadratic: { from: point(-10, 0), cp: point(-10, -8), to: point(0, -8) } },
          { quadratic: { cp: point(10, -8), to: point(10, 0) } },
          { quadratic: { cp: point(10, 8), to: point(0, 8) } },
          { quadratic: { cp: point(-10, 8), to: point(-10, 0) } },
        ],
      };
      break;
    default:
      throw new Error(`Unknown family ${family}`);
  }
  if (withHole) object.holes = [{ type: "circle", center: point(0, 0), radius: 2 * scale }];
  return object;
}

function makeFixtures() {
  const rotate = ([x, y]) => [0.8 * x - 0.6 * y, 0.6 * x + 0.8 * y];
  const angledContacts = ["edge", "point"].flatMap((kind) =>
    [-2e-7, -1e-7, -5e-8, 0, 5e-8, 1e-7, 2e-7].map((gap) => {
      const base = [[0, 0], [10, 0], [10, 10], [0, 10]].map(rotate);
      const tool = (kind === "edge"
        ? [[10 + gap, 0], [20 + gap, 0], [20 + gap, 10], [10 + gap, 10]]
        : [[10 + gap, 5], [15 + gap, 2], [15 + gap, 8]]).map(rotate);
      return {
        kind, gap, base, tool,
        counts: gap < -1e-7 ? [1, 1, 1, 2] : kind === "point" ? [2, 0, 1, 2]
          : gap > 1e-7 ? [2, 0, 1, 2] : [1, 0, 1, 1],
        ...(kind === "point" && gap >= -1e-7 ? { tip: rotate([gap <= 1e-7 ? 10 : 10 + gap, 5]) } : {}),
      };
    }));
  const relationships = [
    { id: "overlap", x: 6, scale: 1 },
    { id: "containment", x: 0, scale: 0.45 },
    { id: "disjoint", x: 30, scale: 1 },
    { id: "tangent", x: 20, scale: 1 },
    { id: "coincident", x: 0, scale: 1 },
    { id: "hole", x: 6, scale: 0.65, baseHole: true },
  ];
  return {
    schemaVersion: 1,
    unit: "mm",
    families,
    operations,
    internalTangency: [
      { centerX: 4.9999998, holes: 1 },
      { centerX: 4.99999995, error: "HOLE_OUTSIDE_BOUNDARY" },
      { centerX: 5, error: "HOLE_OUTSIDE_BOUNDARY" },
      { centerX: 5.00000005, error: "HOLE_OUTSIDE_BOUNDARY" },
      { centerX: 5.0000002, holes: 0 },
    ],
    edgeContacts: [
      { gap: -0.0000002, counts: [1, 1, 1, 2] },
      { gap: -0.0000001, counts: [1, 0, 1, 1] },
      { gap: -0.00000005, counts: [1, 0, 1, 1] },
      { gap: 0, counts: [1, 0, 1, 1] },
      { gap: 0.00000005, counts: [1, 0, 1, 1] },
      { gap: 0.0000001, counts: [1, 0, 1, 1] },
      { gap: 0.0000002, counts: [2, 0, 1, 2] },
    ],
    angledContacts,
    naryContacts: {
      objects: {
        a: { type: "rect", size: [10, 10], place: { topLeft: [0, 0] } },
        b: { type: "rect", size: [10, 10], place: { topLeft: [10.00000005, 0] } },
        c: { type: "rect", size: [10, 10], place: { topLeft: [20.0000001, 0] } },
      },
      orders: [["a", "b", "c"], ["a", "c", "b"], ["b", "a", "c"],
        ["b", "c", "a"], ["c", "a", "b"], ["c", "b", "a"]],
      counts: [1, 0, 1, 1],
    },
    holeSeparation: [
      { gap: 0, error: "HOLE_OVERLAP" },
      { gap: 0.00000005, error: "HOLE_OVERLAP" },
      { gap: 0.0000001, error: "HOLE_OVERLAP" },
      { gap: 0.0000002 },
    ],
    naryParity: {
      orders: [["base", "tool", "tool"], ["tool", "base", "tool"], ["tool", "tool", "base"]],
      area: 400,
    },
    touchingFaces: {
      objects: {
        base: { type: "rect", size: [20, 20], place: { center: [10, 10] } },
        a: { type: "rect", size: [10, 10], place: { topLeft: [2, 2] } },
        b: { type: "rect", size: [10, 10], place: { topLeft: [8, 8] } },
      },
      orders: [["base", "a", "b"], ["base", "b", "a"], ["a", "b", "base"],
        ["a", "base", "b"], ["b", "base", "a"], ["b", "a", "base"]],
      outerAreas: [400, 16], holeAreas: [[184], []],
    },
    composition: {
      translation: [3, 0],
      base: { type: "rect", size: [22, 18], place: { center: [0, 0] } },
      source: Object.fromEntries(families.map((family) => [family, shape(family, 0, 1)])),
      direct: Object.fromEntries(families.map((family) => [family, shape(family, 3, 1)])),
      transforms: [
        { id: "rotate", direct: [{ rotate: { angle: "30deg", origin: [0, 0] } }] },
        { id: "scale", direct: [{ scale: { factor: [1.5, 0.75], origin: [0, 0] } }] },
        { id: "mirror", direct: [{ mirror: { axis: "x", origin: [2, 0] } }] },
        {
          // Scaling about (0, 0), then translating by (3, 2), equals
          // scaling about (-6, 8). Each transform has a single operation.
          id: "nested_scale_translate",
          direct: [{ scale: { factor: [1.5, 0.75], origin: [-6, 8] } }],
          inner: [{ scale: { factor: [1.5, 0.75], origin: [0, 0] } }],
          outer: [{ translate: [3, 2] }],
        },
      ],
    },
    validation: operations.flatMap((operation) => [
      ...[
        { id: "mode", result: { mode: "other" }, code: "INVALID_VALUE", field: "result.mode", phase: "validate" },
        { id: "multi_pick", result: { mode: "multi", pick: 0 }, code: "INVALID_VALUE", field: "result.pick", phase: "validate" },
        { id: "default_pick", result: { pick: 0 }, code: "INVALID_VALUE", field: "result.pick", phase: "validate" },
        { id: "fraction", result: { mode: "single", pick: 0.5 }, code: "INVALID_VALUE", field: "result.pick", phase: "resolve" },
        { id: "unknown", result: { mode: "single", pick: "missingPick" }, code: "UNKNOWN_IDENTIFIER", field: "result.pick", phase: "validate" },
        { id: "positive_oob", result: { mode: "single", pick: 99 }, code: "INVALID_COLLECTION_ACCESS", field: "result.pick", phase: "resolve" },
        { id: "negative_oob", result: { mode: "single", pick: -99 }, code: "INVALID_COLLECTION_ACCESS", field: "result.pick", phase: "resolve" },
      ].map((item) => ({ operation, relation: "overlap", ...item })),
      ...(operation === "union" ? [] : [{
        operation, id: "empty", relation: operation === "intersect" ? "disjoint" : "identical",
        result: { mode: "single" }, code: "BOOLEAN_EMPTY_RESULT", field: "", phase: "resolve",
      }]),
    ]),
    scenarios: relationships.map(({ id, x, scale, baseHole }) => ({
      id,
      base: Object.fromEntries(families.map((family) => [family, shape(family, 0, 1, baseHole)])),
      tool: Object.fromEntries(families.map((family) => [family, shape(family, x, scale)])),
    })),
  };
}

function makeDocument(fixture, scenario, expected) {
  const objects = {};
  for (const family of fixture.families) {
    objects[`base_${family}`] = scenario.base[family];
    objects[`tool_${family}`] = scenario.tool[family];
  }
  for (const operation of fixture.operations) {
    for (const base of fixture.families) {
      for (const tool of fixture.families) {
        const id = `${operation}_${base}_${tool}`;
        const operands = operation === "subtract"
          ? { base: `base_${base}`, tools: [`tool_${tool}`] }
          : { shapes: [`base_${base}`, `tool_${tool}`] };
        objects[id] = { type: "boolean", operation, ...operands, result: { mode: "multi" } };
        if (expected?.[id]?.length) {
          for (const { key, value } of selectionCases(expected[id].length, /_rect_(rect|circle)$/.test(id))) {
            objects[`${id}_${key}`] = {
              type: "boolean", operation, ...operands,
              result: { mode: "single", ...(value === undefined ? {} : { pick: value }) },
            };
          }
        }
      }
    }
  }
  return { version: 0.5, scene: { unit: fixture.unit }, objects };
}

function selectionCases(count, extended) {
  return [
    { key: "default", value: undefined, index: 0 },
    { key: "first", value: "first", index: 0 },
    { key: "last", value: "last", index: count - 1 },
    ...(extended ? [
      { key: "zero", value: 0, index: 0 },
      { key: "negative_one", value: -1, index: count - 1 },
    ] : []),
    ...(extended && count > 1 ? [
      { key: "one", value: 1, index: 1 },
      { key: "negative_two", value: -2, index: count - 2 },
    ] : []),
  ];
}

function ringArea(points) {
  return points.reduce((sum, point, index) => {
    const next = points[(index + 1) % points.length];
    return sum + point.x * next.y - next.x * point.y;
  }, 0) / 2;
}

function holePoints(hole) {
  return hole.segments.map((segment) => ({ x: segment.x1, y: segment.y1 }));
}

function round(value) {
  const result = Number(value.toFixed(9));
  return Object.is(result, -0) ? 0 : result;
}

// Sample the canonical ring by distance so harmless differences in vertex
// subdivision do not change the comparison.
function ringSummary(points) {
  const oriented = ringArea(points) < 0 ? [...points].reverse() : [...points];
  const minX = Math.min(...oriented.map((point) => point.x));
  let start = -1;
  for (let index = 0; index < oriented.length; index++) {
    if (oriented[index].x <= minX + 0.000002 &&
        (start < 0 || oriented[index].y < oriented[start].y)) start = index;
  }
  points = [...oriented.slice(start), ...oriented.slice(0, start)];
  const lengths = points.map((p, index) => {
    const next = points[(index + 1) % points.length];
    return Math.hypot(next.x - p.x, next.y - p.y);
  });
  const perimeter = lengths.reduce((sum, length) => sum + length, 0);
  const samples = [];
  for (let sample = 0; sample < 8; sample += 1) {
    let distance = perimeter * sample / 8;
    let index = 0;
    while (index < lengths.length - 1 && distance > lengths[index]) distance -= lengths[index++];
    const p = points[index], next = points[(index + 1) % points.length];
    const t = lengths[index] ? distance / lengths[index] : 0;
    samples.push([round(p.x + t * (next.x - p.x)), round(p.y + t * (next.y - p.y))]);
  }
  return { area: round(Math.abs(ringArea(points))), samples };
}

function islandSummary(object) {
  if (object?.type !== "boolean") throw new Error(`Expected a Boolean island, got ${object?.type}`);
  return {
    outer: ringSummary(object.points),
    holes: (object.holes ?? []).map((hole) => ringSummary(holePoints(hole))),
  };
}

function summarize(scene, fixture) {
  const result = {};
  for (const operation of fixture.operations) {
    for (const base of fixture.families) {
      for (const tool of fixture.families) {
        const id = `${operation}_${base}_${tool}`;
        const collection = scene.objects[id];
        if (collection?.type !== "collection") throw new Error(`${id}: expected collection`);
        result[id] = collection.children.map((child) => islandSummary(scene.objects[child]));
      }
    }
  }
  return result;
}

function assertClose(actual, expected, path, tolerance = 0.000002) {
  if (typeof expected === "number") {
    if (typeof actual !== "number" || Math.abs(actual - expected) > tolerance) {
      throw new Error(`${path}: expected ${expected}, got ${actual}`);
    }
    return;
  }
  if (Array.isArray(expected)) {
    if (!Array.isArray(actual) || actual.length !== expected.length) throw new Error(`${path}: array length differs`);
    expected.forEach((item, index) => assertClose(actual[index], item, `${path}[${index}]`, tolerance));
    return;
  }
  if (expected && typeof expected === "object") {
    if (!actual || typeof actual !== "object") throw new Error(`${path}: expected object`);
    for (const key of Object.keys(expected)) assertClose(actual[key], expected[key], `${path}.${key}`, tolerance);
    return;
  }
  if (actual !== expected) throw new Error(`${path}: expected ${expected}, got ${actual}`);
}

function areaOfIslands(islands) {
  return islands.reduce((sum, island) => sum + island.outer.area - island.holes.reduce((holes, hole) => holes + hole.area, 0), 0);
}

function checkAreaIdentities(scene, fixture, summary) {
  for (const base of fixture.families) {
    for (const tool of fixture.families) {
      const baseShape = normalizeClosedShape(scene.objects[`base_${base}`], scene.objects, { curveTolerance: 0.01 });
      const toolShape = normalizeClosedShape(scene.objects[`tool_${tool}`], scene.objects, { curveTolerance: 0.01 });
      const area = (shape) => Math.abs(ringArea(shape.outer)) - (shape.holes ?? []).reduce((sum, hole) => sum + Math.abs(ringArea(hole)), 0);
      const union = areaOfIslands(summary[`union_${base}_${tool}`]);
      const intersect = areaOfIslands(summary[`intersect_${base}_${tool}`]);
      const subtract = areaOfIslands(summary[`subtract_${base}_${tool}`]);
      const xor = areaOfIslands(summary[`xor_${base}_${tool}`]);
      for (const [name, actual, expected] of [
        ["union + intersect", union + intersect, area(baseShape) + area(toolShape)],
        ["xor", xor, union - intersect],
        ["subtract + intersect", subtract + intersect, area(baseShape)],
      ]) {
        const tolerance = Math.max(0.00002, Math.abs(expected) * 0.0000001);
        assertClose(actual, expected, `${base} × ${tool}: ${name}`, tolerance);
      }
    }
  }
}

function checkRenderer(scene, summary, scenario) {
  const svg = renderToSVG(scene);
  const projected = new Map(projectSVGSemanticScene(scene).objects.map((object) => [object.id, object]));
  const paths = new Map([...svg.matchAll(/<path\b[^>]*>/g)].map(([tag]) => [
    tag.match(/\bid="([^"]+)"/)?.[1], tag,
  ]));
  for (const id of Object.keys(summary)) {
    for (const child of scene.objects[id].children) {
      const object = scene.objects[child];
      const geometry = projected.get(child)?.geometry;
      const tag = paths.get(child);
      const path = `${scenario}.${child}`;
      if (!geometry || !tag) throw new Error(`${path}: missing SVG projection or path`);
      assertClose(geometry.points, object.points, `${path}.projection.points`);
      assertClose(geometry.holes?.length ?? 0, object.holes?.length ?? 0, `${path}.projection.holes`, 0);
      const d = tag.match(/\bd="([^"]*)"/)?.[1] ?? "";
      const moves = (d.match(/\bM\s/g) ?? []).length;
      const closes = (d.match(/\bZ\b/g) ?? []).length;
      const ringCount = 1 + (object.holes?.length ?? 0);
      assertClose(moves, ringCount, `${path}.svg.moves`, 0);
      assertClose(closes, ringCount, `${path}.svg.closes`, 0);
      if (ringCount > 1 && !tag.includes('fill-rule="evenodd"')) {
        throw new Error(`${path}: SVG holes lack even-odd fill`);
      }
      const coordinates = [...d.matchAll(/[ML]\s*([-+\d.eE]+)\s+([-+\d.eE]+)/g)]
        .map((match) => [Number(match[1]), Number(match[2])]);
      const rings = [object.segments, ...(object.holes ?? []).map((hole) => hole.segments)];
      const expected = rings.flatMap((ring) => [
        [ring[0].x1, ring[0].y1], ...ring.map((segment) => [segment.x2, segment.y2]),
      ]);
      assertClose(coordinates, expected, `${path}.svg.coordinates`);
    }
  }
}

function checkCli(document, scene, scenario, unit) {
  const directory = mkdtempSync(resolve(tmpdir(), "relgeo-boolean-matrix-"));
  try {
    const input = resolve(directory, "document.json");
    writeFileSync(input, JSON.stringify(document));
    const result = spawnSync(process.execPath, [resolve(root, "cli/bin/relgeo.js"), "compile", input,
      "--format", "svg", "--unit", unit], { cwd: root, encoding: "utf8", maxBuffer: 128 * 1024 * 1024 });
    if (result.status !== 0) throw new Error(`${scenario}: CLI failed: ${result.error ?? result.stderr}`);
    if (result.stdout.trimEnd() !== renderToSVG(scene).trimEnd()) {
      throw new Error(`${scenario}: CLI SVG differs from the renderer`);
    }
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

function checkInternalTangency(fixture) {
  for (const boundary of fixture.internalTangency) {
    const document = {
      version: 0.5, scene: { unit: fixture.unit },
      objects: {
        base: { type: "rect", size: [20, 20], place: { center: [0, 0] } },
        tool: { type: "circle", center: [boundary.centerX, 0], radius: 5 },
        result: { type: "boolean", operation: "subtract", base: "base", tools: ["tool"] },
      },
    };
    let scene;
    try {
      scene = resolveGeometry(document, { mode: "validate" });
    } catch (error) {
      if (boundary.error && error.code === boundary.error) {
        assertClose(error.path, "objects.result", "internalTangency.error.path");
        assertClose(error.phase, "resolve", "internalTangency.error.phase");
        continue;
      }
      throw error;
    }
    if (boundary.error) throw new Error(`Internal tangency ${boundary.centerX} should fail with ${boundary.error}`);
    const children = scene.objects.result.children;
    assertClose(children.length, 1, `internalTangency.${boundary.centerX}.islands`, 0);
    assertClose(scene.objects[children[0]].holes?.length ?? 0, boundary.holes, `internalTangency.${boundary.centerX}.holes`, 0);
  }
  console.log(`[PASS] internal tangency: ${fixture.internalTangency.length} boundaries`);
}

function checkEdgeContacts(fixture) {
  for (const { gap, counts } of fixture.edgeContacts) {
    const objects = {
      a: { type: "rect", size: [10, 10], place: { topLeft: [0, 0] } },
      b: { type: "rect", size: [10, 10], place: { topLeft: [10 + gap, 0] } },
    };
    for (const operation of fixture.operations) {
      for (const [suffix, refs] of [["ab", ["a", "b"]], ["ba", ["b", "a"]]]) {
        objects[`${operation}_${suffix}`] = {
          type: "boolean", operation,
          ...(operation === "subtract" ? { base: refs[0], tools: [refs[1]] } : { shapes: refs }),
        };
      }
    }
    const scene = resolveGeometry({ version: 0.5, scene: { unit: fixture.unit }, objects }, { mode: "validate" });
    for (const [index, operation] of fixture.operations.entries()) {
      for (const suffix of ["ab", "ba"]) {
        assertClose(scene.objects[`${operation}_${suffix}`].children.length, counts[index],
          `edgeContacts.${gap}.${operation}.${suffix}`, 0);
      }
    }
  }
  console.log(`[PASS] edge contacts: ${fixture.edgeContacts.length} boundaries in both operand orders`);
}

function checkAngledContacts(fixture) {
  for (const { kind, gap, base, tool, counts, tip } of fixture.angledContacts) {
    const objects = { a: { type: "polygon", points: base }, b: { type: "polygon", points: tool } };
    for (const operation of fixture.operations) {
      for (const [suffix, refs] of [["ab", ["a", "b"]], ["ba", ["b", "a"]]]) {
        objects[`${operation}_${suffix}`] = {
          type: "boolean", operation,
          ...(operation === "subtract" ? { base: refs[0], tools: [refs[1]] } : { shapes: refs }),
        };
      }
    }
    const tinyOverlap = kind === "point" && gap < -1e-7;
    if (tinyOverlap) {
      objects.chained = { type: "boolean", operation: "union", shapes: ["intersect_ab[0]", "intersect_ab[0]"] };
    }
    const scene = resolveGeometry({ version: 0.5, scene: { unit: fixture.unit }, objects }, { mode: "validate" });
    for (const [index, operation] of fixture.operations.entries()) {
      for (const suffix of ["ab", "ba"]) {
        assertClose(scene.objects[`${operation}_${suffix}`].children.length, counts[index],
          `angledContacts.${kind}.${gap}.${operation}.${suffix}`, 0);
      }
    }
    if (tip) {
      const points = scene.objects.union_ab.children.flatMap((id) => scene.objects[id].points);
      const distance = Math.min(...points.map((p) => Math.hypot(p.x - tip[0], p.y - tip[1])));
      if (distance > 1.5e-8) throw new Error(`angledContacts.${kind}.${gap}: missing tip, distance ${distance}`);
    }
    if (tinyOverlap) {
      const ids = scene.objects.chained.children;
      const area = Math.abs(signedRingArea(scene.objects[ids[0]].points));
      if (ids.length !== 1 || area < 1e-14 || area > 4e-14) {
        throw new Error(`angledContacts.${kind}.${gap}: invalid chained area ${area}`);
      }
    }
  }
  console.log(`[PASS] angled contacts: ${fixture.angledContacts.length} boundaries in both operand orders`);
}

function checkNaryContacts(fixture) {
  const { objects: inputs, orders, counts } = fixture.naryContacts;
  for (const [index, operation] of fixture.operations.entries()) {
    let expected;
    for (const order of orders) {
      const operands = operation === "subtract"
        ? { base: "a", tools: order.filter((id) => id !== "a") } : { shapes: order };
      const scene = resolveGeometry({
        version: 0.5, scene: { unit: fixture.unit },
        objects: { ...inputs, result: { type: "boolean", operation, ...operands } },
      }, { mode: "validate" });
      const children = scene.objects.result.children;
      assertClose(children.length, counts[index], `naryContacts.${operation}.${order}.count`, 0);
      const result = children.map((id) => islandSummary(scene.objects[id]));
      if (expected) assertClose(result, expected, `naryContacts.${operation}.${order}`);
      else expected = result;
    }
  }
  console.log("[PASS] n-ary contacts: six operand permutations");
}

function checkValidation(fixture) {
  for (const test of fixture.validation) {
    const toolX = test.relation === "identical" ? 0 : test.relation === "disjoint" ? 30 : 5;
    const operands = test.operation === "subtract" ? { base: "base", tools: ["tool"] } : { shapes: ["base", "tool"] };
    const document = {
      version: 0.5, scene: { unit: fixture.unit },
      objects: {
        base: { type: "rect", size: [10, 10], place: { center: [0, 0] } },
        tool: { type: "rect", size: [10, 10], place: { center: [toolX, 0] } },
        result: { type: "boolean", operation: test.operation, ...operands, result: test.result },
      },
    };
    const label = `validation.${test.operation}.${test.id}`;
    try {
      resolveGeometry(document, { mode: "validate" });
    } catch (error) {
      assertClose(error.code, test.code, `${label}.code`);
      assertClose(error.path, `objects.result${test.field ? `.${test.field}` : ""}`, `${label}.path`);
      assertClose(error.phase, test.phase, `${label}.phase`);
      // Public diagnostics may classify a resolver failure as runtime. Compare
      // their contract to the public projection of the strict error.
      const expected = toDiagnostic(error);
      const source = JSON.stringify(document, null, 2);
      for (const [surface, diagnostics] of [
        ["core", collectDiagnostics(source)],
        ["language-service", new RelGeoLanguageService().getDiagnostics(source, true)],
      ]) {
        if (!diagnostics.some((diagnostic) => diagnostic.code === expected.code &&
          diagnostic.path === expected.path && diagnostic.phase === expected.phase)) {
          throw new Error(`${label}.${surface}: missing ${expected.code} at ${expected.path} (${expected.phase}): ${JSON.stringify(diagnostics)}`);
        }
      }
      const cli = spawnSync(process.execPath, [resolve(root, "cli/dist/index.mjs"), "check", "-", "--diagnostics", "json"], {
        input: source, encoding: "utf8", cwd: root,
      });
      if (cli.status === 0 || !cli.stderr.trim()) throw new Error(`${label}.cli: expected a diagnostic`);
      const diagnostic = JSON.parse(cli.stderr.trim());
      // CLI compiles source, which may reject structural errors during parsing.
      let compileError;
      try { compileRelGeo(source); } catch (error) { compileError = toDiagnostic(error); }
      if (!compileError) throw new Error(`${label}: compilation should fail`);
      for (const field of ["code", "path"]) assertClose(compileError[field], expected[field], `${label}.compile.${field}`);
      for (const field of ["code", "path", "phase"]) assertClose(diagnostic[field], compileError[field], `${label}.cli.${field}`);
      continue;
    }
    throw new Error(`${label}: expected ${test.code}`);
  }
  console.log(`[PASS] validation: ${fixture.validation.length} diagnostic boundaries on Core, language service, and CLI`);
}

function checkNaryParity(fixture) {
  for (const shapes of fixture.naryParity.orders) {
    const scene = resolveGeometry({
      version: 0.5, scene: { unit: fixture.unit },
      objects: {
        base: { type: "rect", size: [20, 20], place: { center: [0, 0] } },
        tool: { type: "circle", center: [5, 0], radius: 5 },
        result: { type: "boolean", operation: "xor", shapes },
      },
    }, { mode: "validate" });
    const children = scene.objects.result.children;
    assertClose(children.length, 1, "naryParity.islands", 0);
    const island = scene.objects[children[0]];
    assertClose(island.holes?.length ?? 0, 0, "naryParity.holes", 0);
    assertClose(Math.abs(ringArea(island.points)), fixture.naryParity.area, "naryParity.area");
  }
  console.log("[PASS] n-ary parity: touching intermediate hole cancels in every operand order");
}

function checkHoleSeparation(fixture) {
  const rect = (x, y, width, height) => ({ type: "rect", size: [width, height], place: { topLeft: [x, y] } });
  for (const boundary of fixture.holeSeparation) {
    const document = {
      version: 0.5, scene: { unit: fixture.unit }, objects: {
        base: { ...rect(0, 0, 20, 20), holes: [rect(2, 2, 4, 4), rect(6 + boundary.gap, 2, 4, 4)] },
        other: rect(30, 0, 1, 1),
        result: { type: "boolean", operation: "union", shapes: ["base", "other"] },
      },
    };
    let scene;
    try {
      scene = resolveGeometry(document, { mode: "validate" });
    } catch (error) {
      if (!boundary.error || error.code !== boundary.error) throw error;
      continue;
    }
    if (boundary.error) throw new Error(`hole separation ${boundary.gap}: expected ${boundary.error}`);
    assertClose(scene.objects.result.children.length, 2, `holeSeparation.${boundary.gap}.islands`, 0);
  }
  console.log("[PASS] hole separation: exact topology threshold and adjacent distances");
}

function checkEmptySingleResults(fixture, expected) {
  let count = 0;
  for (const scenario of fixture.scenarios) {
    for (const [id, islands] of Object.entries(expected[scenario.id])) {
      if (islands.length) continue;
      const [operation, base, tool] = id.split("_");
      const operands = operation === "subtract" ? { base: "base", tools: ["tool"] } : { shapes: ["base", "tool"] };
      const document = {
        version: 0.5, scene: { unit: fixture.unit }, objects: {
          base: scenario.base[base], tool: scenario.tool[tool],
          result: { type: "boolean", operation, ...operands, result: { mode: "single" } },
        },
      };
      let error;
      try { resolveGeometry(document, { mode: "validate" }); } catch (caught) { error = caught; }
      if (error?.code !== "BOOLEAN_EMPTY_RESULT" || error.path !== "objects.result" || error.phase !== "resolve") {
        throw new Error(`${scenario.id}.${id}: empty single diagnostic ${JSON.stringify(error)}`);
      }
      count++;
    }
  }
  console.log(`[PASS] empty single: ${count} operation and shape combinations`);
}

function checkTouchingFaces(fixture) {
  const { objects, orders, outerAreas, holeAreas } = fixture.touchingFaces;
  for (const shapes of orders) {
    const scene = resolveGeometry({
      version: 0.5, scene: { unit: fixture.unit },
      objects: { ...objects, result: { type: "boolean", operation: "xor", shapes } },
    }, { mode: "validate" });
    const islands = scene.objects.result.children.map((id) => scene.objects[id]);
    assertClose(islands.map((island) => Math.abs(ringArea(island.points))), outerAreas, "touchingFaces.outerAreas");
    assertClose(islands.map((island) => (island.holes ?? []).map((hole) => Math.abs(ringArea(holePoints(hole))))), holeAreas, "touchingFaces.holeAreas");
  }
  console.log("[PASS] touching faces: XOR recovers islands at hole junctions in all operand orders");
}

function checkComposition(fixture) {
  const [dx, dy] = fixture.composition.translation;
  const checkVariants = (family, label, objects) => {
    Object.assign(objects, {
      single: { type: "boolean", operation: "union", shapes: ["moved", "moved"], result: { mode: "single" } },
      multi: { type: "boolean", operation: "union", shapes: ["moved", "moved"] },
    });
    for (const operation of fixture.operations) {
      for (const [variant, ref] of Object.entries({ direct: "direct", clone: "moved", single: "single", child: "multi[0]" })) {
        const operands = operation === "subtract" ? { base: "base", tools: [ref] } : { shapes: ["base", ref] };
        objects[`${operation}_${variant}`] = { type: "boolean", operation, ...operands };
      }
    }
    const scene = resolveGeometry({ version: 0.5, scene: { unit: fixture.unit }, objects }, { mode: "validate" });
    const islands = (id) => scene.objects[id].children.map((child) => islandSummary(scene.objects[child]));
    for (const operation of fixture.operations) {
      const expected = islands(`${operation}_direct`);
      for (const variant of ["clone", "single", "child"]) {
        assertClose(islands(`${operation}_${variant}`), expected, `composition.${family}.${label}.${operation}.${variant}`);
      }
    }
  };
  for (const family of fixture.families) {
    const common = {
      base: fixture.composition.base,
      source: fixture.composition.source[family],
    };
    checkVariants(family, "translate", {
      ...common, direct: fixture.composition.direct[family],
      moved: { type: "clone", of: "source", transform: [{ translate: [dx, dy] }] },
    });
    for (const transform of fixture.composition.transforms) {
      checkVariants(family, transform.id, {
        ...common, direct: { ...common.source, transform: transform.direct },
        ...(transform.inner ? { inner: { type: "clone", of: "source", transform: transform.inner } } : {}),
        moved: { type: "clone", of: transform.inner ? "inner" : "source", transform: transform.outer ?? transform.direct },
      });
    }
  }
  console.log(`[PASS] composition: ${fixture.families.length * fixture.operations.length * (1 + fixture.composition.transforms.length)} transformed and chained cases`);
}

const fixturePath = resolve(fixtureDir, "cases.json");
const expectedPath = resolve(fixtureDir, "expected.json");
const write = process.argv.includes("--write");
const fixture = makeFixtures();
if (process.argv.includes("--diagnose")) {
  const selected = process.argv.find((arg) => arg.startsWith("--scenario="))?.split("=")[1];
  for (const scenario of fixture.scenarios.filter((item) => !selected || item.id === selected)) {
    const document = makeDocument(fixture, scenario);
    const ids = Object.keys(document.objects).filter((id) => document.objects[id].type === "boolean");
    const failures = [];
    for (const id of ids) {
      const objects = Object.fromEntries(Object.entries(document.objects).filter(([key, value]) => value.type !== "boolean" || key === id));
      try {
        resolveGeometry({ ...document, objects });
      } catch (error) {
        failures.push(`${id}: ${error.code ?? "ERROR"} ${error.message}`);
      }
    }
    console.log(`${scenario.id}: ${ids.length - failures.length}/${ids.length} resolved`);
    failures.forEach((failure) => console.log(failure));
  }
  process.exit(0);
}
const expected = write ? {} : JSON.parse(readFileSync(expectedPath, "utf8"));
if (!write) assertClose(JSON.parse(readFileSync(fixturePath, "utf8")), fixture, "fixture", 0);

for (const scenario of fixture.scenarios) {
  const document = makeDocument(fixture, scenario, write ? undefined : expected[scenario.id]);
  const scene = resolveGeometry(document, { mode: "validate" });
  const actual = summarize(scene, fixture);
  checkAreaIdentities(scene, fixture, actual);
  checkRenderer(scene, actual, scenario.id);
  checkCli(document, scene, scenario.id, fixture.unit);
  if (write) {
    expected[scenario.id] = actual;
  } else {
    assertClose(actual, expected[scenario.id], scenario.id);
    for (const [id, islands] of Object.entries(expected[scenario.id])) {
      if (!islands.length) continue;
      for (const { key, index } of selectionCases(islands.length, /_rect_(rect|circle)$/.test(id))) {
        assertClose(islandSummary(scene.objects[`${id}_${key}`]), islands[index], `${scenario.id}.${id}.${key}`);
      }
    }
  }
  console.log(`[PASS] ${scenario.id}: ${Object.keys(actual).length} Boolean results`);
}
checkInternalTangency(fixture);
checkEdgeContacts(fixture);
checkAngledContacts(fixture);
checkNaryContacts(fixture);
checkHoleSeparation(fixture);
checkValidation(fixture);
checkNaryParity(fixture);
checkTouchingFaces(fixture);
checkComposition(fixture);
if (!write) checkEmptySingleResults(fixture, expected);

if (write) {
  mkdirSync(fixtureDir, { recursive: true });
  writeFileSync(fixturePath, `${JSON.stringify(fixture, null, 2)}\n`);
  const formatted = Object.entries(expected).map(([scenario, results]) =>
    `  "${scenario}": {\n${Object.entries(results).map(([id, islands]) =>
      `    "${id}": ${JSON.stringify(islands)}`).join(",\n")}\n  }`);
  writeFileSync(expectedPath, `{\n${formatted.join(",\n")}\n}\n`);
  console.log("Wrote Boolean matrix fixtures. Review changes before committing.");
} else {
  console.log("Boolean matrix matches the shared snapshots and area identities.");
}
