#!/usr/bin/env node

import { spawnSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { resolveGeometry } from "../core/dist/index.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const operations = ["union", "intersect", "subtract", "xor"];

function project(document) {
  try {
    const scene = resolveGeometry(document, { mode: "validate" });
    return scene.objects.result.children.map((id) => {
      const island = scene.objects[id];
      return {
        outer: island.points.map(({ x, y }) => [x, y]),
        holes: (island.holes ?? []).map((hole) => hole.segments.map(({ x1, y1 }) => [x1, y1])),
      };
    });
  } catch (error) {
    if (!error.code) throw error;
    return { error: error.code, path: error.path ?? null, phase: error.phase ?? null };
  }
}

if (process.argv.includes("--worker")) {
  const cases = JSON.parse(readFileSync(0, "utf8"));
  writeFileSync(1, JSON.stringify(Object.fromEntries(cases.map(({ id, document }) => [id, project(document)]))));
  process.exit(0);
}

function random(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

function makeCases() {
  const cases = [];
  for (let seed = 1; seed <= 24; seed++) {
    const next = random(seed === 1 ? seed : Math.imul(seed, 0x9e3779b1));
    const position = () => Math.round((next() - 0.5) * 36);
    const x = position(), y = position();
    const objects = {
      s0: { type: "rect", size: [56, 48], place: { center: [0, 0] } },
      s1: { type: "circle", center: [x, y], radius: 8 + seed % 5 },
      s2: { type: "ellipse", center: [position(), position()], rx: 12, ry: 6, rotation: 0.3 + seed * 0.07 },
      s3: { type: "polygon", points: [[x - 9, y - 5], [x + 6, y - 8], [x + 10, y + 4], [x - 5, y + 9]] },
      s4: {
        type: "path", closed: true,
        segments: [
          { quadratic: { from: [-10, 0], cp: [0, -20], to: [10, 0] } },
          { quadratic: { cp: [0, 20], to: [-10, 0] } },
        ],
        transform: [{ translate: [position(), position()] }],
      },
    };
    for (const operation of operations) {
      const refs = ["s0", "s1", "s2", "s3", "s4"];
      const orders = operation === "subtract"
        ? [refs.slice(1), refs.slice(1).reverse(), ["s3", "s4", "s1", "s2"]]
        : [refs, [...refs].reverse(), ["s2", "s4", "s0", "s3", "s1"]];
      orders.forEach((order, index) => {
        const operands = operation === "subtract" ? { base: "s0", tools: order } : { shapes: order };
        cases.push({
          id: `${seed}.${operation}.${index}`,
          document: { version: 0.5, scene: { unit: "mm" }, objects: {
            ...objects, result: { type: "boolean", operation, ...operands },
          } },
        });
      });
    }
  }
  return cases;
}

function runWorker(executable, args, cases) {
  const child = spawnSync(executable, args, {
    cwd: root, input: JSON.stringify(cases), encoding: "utf8",
    maxBuffer: 128 * 1024 * 1024, timeout: 180_000,
    env: { ...process.env, CI: "true", DART_SUPPRESS_ANALYTICS: "true" },
  });
  if (child.error || child.status !== 0) throw new Error(`Worker failed: ${child.error ?? child.stderr}`);
  return JSON.parse(child.stdout);
}

function ringArea(ring) {
  return Math.abs(ring.reduce((area, [x, y], index) => {
    const [nx, ny] = ring[(index + 1) % ring.length];
    return area + x * ny - nx * y;
  }, 0) / 2);
}

function distanceToRing([x, y], ring) {
  let distance = Infinity;
  for (let index = 0; index < ring.length; index++) {
    const [sx, sy] = ring[index];
    const [ex, ey] = ring[(index + 1) % ring.length];
    const dx = ex - sx, dy = ey - sy, length = dx * dx + dy * dy;
    const t = length ? Math.max(0, Math.min(1, ((x - sx) * dx + (y - sy) * dy) / length)) : 0;
    distance = Math.min(distance, Math.hypot(x - sx - t * dx, y - sy - t * dy));
  }
  return distance;
}

function compareRing(a, b, label) {
  const area = ringArea(a), otherArea = ringArea(b);
  if (Math.abs(area - otherArea) > Math.max(0.0001, area * 1e-8)) {
    throw new Error(`${label}: area ${area} != ${otherArea}`);
  }
  for (const [source, target] of [[a, b], [b, a]]) {
    for (let index = 0; index < source.length; index++) {
      const p = source[index], next = source[(index + 1) % source.length];
      for (const sample of [p, [(p[0] + next[0]) / 2, (p[1] + next[1]) / 2]]) {
        const distance = distanceToRing(sample, target);
        if (distance > 0.000002) throw new Error(`${label}: boundary distance ${distance}`);
      }
    }
  }
}

function compareResult(a, b, label) {
  if (!Array.isArray(a) || !Array.isArray(b)) {
    const describe = (result) => Array.isArray(result) ? `${result.length} islands` : JSON.stringify(result);
    if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${label}: error/topology differs ${describe(a)} / ${describe(b)}`);
    return;
  }
  if (a.length !== b.length) throw new Error(`${label}: ${a.length} islands != ${b.length}`);
  a.forEach((island, index) => {
    const other = b[index];
    compareRing(island.outer, other.outer, `${label}.island[${index}]`);
    if (island.holes.length !== other.holes.length) throw new Error(`${label}: hole count differs`);
    island.holes.forEach((hole, i) => compareRing(hole, other.holes[i], `${label}.island[${index}].hole[${i}]`));
  });
}

const cases = makeCases();
const dumpCase = process.argv.find((argument) => argument.startsWith("--dump-case="))?.slice(12);
if (dumpCase) {
  const selected = cases.find(({ id }) => id === dumpCase);
  if (!selected) throw new Error(`Unknown case ${dumpCase}`);
  console.log(JSON.stringify(selected.document, null, 2));
  process.exit(0);
}
const nodeArgs = [fileURLToPath(import.meta.url), "--worker"];
const engines = [["typescript", process.execPath, nodeArgs]];
if (process.argv.includes("--flutter")) {
  const dart = process.env.RELGEO_DART_BIN || "dart";
  const version = spawnSync(dart, ["--version"], { encoding: "utf8" });
  if (version.error || version.status !== 0) {
    throw new Error(`Dart SDK unavailable (${dart}). Set RELGEO_DART_BIN to the Dart executable. ${version.error?.message ?? version.stderr}`);
  }
  engines.push(["flutter", dart, [
    `--packages=${resolve(root, "flutter/.dart_tool/package_config.json")}`,
    resolve(root, "flutter/tool/boolean_stress_worker.dart"),
  ]]);
}
let reference;
for (const [name, executable, args] of engines) {
  const first = runWorker(executable, args, cases);
  const second = runWorker(executable, args, cases);
  if (JSON.stringify(first) !== JSON.stringify(second)) throw new Error(`${name}: fresh processes differ`);
  const errorCounts = {};
  for (const { id } of cases) {
    const result = first[id];
    if (result === undefined) throw new Error(`${name}.${id}: missing result`);
    if (!Array.isArray(result)) {
      if (!["HOLE_OVERLAP", "HOLE_OUTSIDE_BOUNDARY"].includes(result.error)) {
        throw new Error(`${name}.${id}: unexpected ${JSON.stringify(result)}`);
      }
      errorCounts[result.error] = (errorCounts[result.error] ?? 0) + 1;
    }
    const base = id.replace(/\.[012]$/, ".0");
    if (id !== base) compareResult(first[base], first[id], `${name}.${base} vs ${id}`);
    if (reference) compareResult(reference[id], first[id], `typescript vs ${name}.${id}`);
  }
  reference ??= first;
  console.log(`[PASS] ${name}: ${cases.length} cases, topology errors ${JSON.stringify(errorCounts)}, permutations and two fresh processes`);
}
