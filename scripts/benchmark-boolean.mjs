#!/usr/bin/env node

import { readFileSync } from "node:fs";
import { performance } from "node:perf_hooks";
import { resolveGeometry } from "../core/dist/index.mjs";
import { normalizeClosedShape } from "../geometry/dist/index.mjs";

const config = JSON.parse(readFileSync(new URL("../fixtures/boolean-matrix/benchmark.json", import.meta.url), "utf8"));
for (const radius of config.radii) {
  const document = {
    version: 0.5, scene: { unit: config.unit },
    objects: {
      circle: { type: "circle", center: [0, 0], radius },
      clip: { type: "rect", size: [radius, 2 * radius], place: { topLeft: [0, -radius] } },
      result: { type: "boolean", operation: "intersect", shapes: ["circle", "clip"] },
    },
  };
  const times = [];
  let scene;
  for (let run = 0; run < config.repetitions; run++) {
    const start = performance.now();
    scene = resolveGeometry(document, { mode: "validate" });
    times.push(performance.now() - start);
    if (scene.objects.result.children.length !== 1) throw new Error("Unexpected Boolean result");
  }
  times.sort((a, b) => a - b);
  console.log(JSON.stringify({
    engine: "typescript", radius, vertices: normalizeClosedShape(scene.objects.circle).outer.length,
    medianMs: Math.round(times[Math.floor(times.length / 2)]),
  }));
}
