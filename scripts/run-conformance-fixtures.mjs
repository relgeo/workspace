#!/usr/bin/env node

import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";

const root = resolve(fileURLToPath(new URL("..", import.meta.url)));
const manifestPath = resolve(root, "fixtures/manifest.json");
const results = [];
const failures = [];

function check(condition, message) {
  const status = condition ? "PASS" : "FAIL";
  results.push({ status, message });
  if (!condition) failures.push(message);
}

function fixtureTree(lang, value) {
  return {
    type: "root",
    children: [{ type: "code", lang, meta: null, value }],
  };
}

function projectScene(scene) {
  return {
    unit: scene.unit,
    autoSize: scene.autoSize,
    padding: scene.padding,
    objects: scene.objects,
    bbox: scene.bbox,
    violations: scene.violations ?? [],
  };
}

function humanReadableHighlightSnapshot(source, semanticLines) {
  return source
    .split("\n")
    .map((line, index) => {
      const tokens = (semanticLines[index]?.tokens ?? [])
        .map((token) => `${token.start}:${token.end}:${token.kind}:${line.slice(token.start, token.end)}`)
        .join(" ");
      const renderedLine = `${String(index + 1).padStart(2, "0")} | ${line} |`;
      return tokens ? `${renderedLine} ${tokens}` : renderedLine;
    })
    .join("\n");
}

function normalizePreviewSvg(svg) {
  return svg.replace(/\s*<title>[\s\S]*?<\/title>\s*<desc>[\s\S]*?<\/desc>/, "");
}

function normalizeReviewSvg(svg) {
  return svg.replace(/[ \t]+$/gm, "").trimEnd();
}

function checkResolvedSceneSnapshot(fixtureId, actualScene, expectedScene, label) {
  const comparison = core.compareResolvedSceneReplay(
    core.projectResolvedScene(expectedScene),
    core.projectResolvedScene(actualScene),
  );
  check(comparison.equal, `${fixtureId}: ${label}`);
}

function checkSvgSemanticSnapshot(fixtureId, actualScene, expectedScene, label) {
  const comparison = renderer.compareSVGSemanticReplay(
    renderer.projectSVGSemanticScene(expectedScene),
    renderer.projectSVGSemanticScene(actualScene),
  );
  check(comparison.equal, `${fixtureId}: ${label}`);
}

function loadModule(relativePath) {
  return import(pathToFileURL(resolve(root, relativePath)).href);
}

function cliCompileArgs(fixturePath, fixture) {
  return [
    "cli/bin/relgeo.js",
    "compile",
    fixturePath,
    "--format",
    "svg",
    ...(fixture.cliUnit ? ["--unit", fixture.cliUnit] : []),
  ];
}

const manifest = JSON.parse(await readFile(manifestPath, "utf8"));
const core = await loadModule("core/dist/index.mjs");
const renderer = await loadModule("renderer-svg/dist/index.mjs");
const languageService = await loadModule("language-service/dist/index.mjs");
const remarkHighlight = await loadModule("remark-relgeo-hl/dist/index.mjs");
const remarkPreview = await loadModule("remark-relgeo/dist/index.mjs");

check(manifest.schemaVersion === 1, "fixture manifest schema version is supported");
check(manifest.compatibilityLine === "0.5", "fixture manifest follows active compatibility line 0.5");
check(manifest.fixtureRoot === "fixtures", "fixture manifest uses the public fixture root");
check(manifest.owner === "relgeo/workspace", "fixture manifest has an explicit owner");
check(manifest.standaloneStrategy?.canonicalOwner === "relgeo/workspace", "fixture manifest makes the canonical owner explicit");
check(manifest.standaloneStrategy?.childRepositoryPolicy === "standalone-local-tests", "fixture manifest keeps child repositories independently testable");
check(manifest.standaloneStrategy?.distribution === "not-published-as-package", "fixture manifest avoids a new public fixture package surface");
check(manifest.standaloneStrategy?.integrationAuthority === "workspace-root-runner", "fixture manifest assigns cross-repo conformance to the root runner");
check(manifest.statusPolicy?.active && manifest.statusPolicy?.["supported-legacy"] && manifest.statusPolicy?.invalid && manifest.statusPolicy?.["runtime-diagnostic"] && manifest.statusPolicy?.["runtime-error"] && manifest.statusPolicy?.capability, "fixture manifest documents every fixture status policy");
check(manifest.versionAcceptance?.active === manifest.compatibilityLine, "fixture manifest identifies the active version");
check(Array.isArray(manifest.versionAcceptance?.supportedLegacy) && manifest.versionAcceptance.supportedLegacy.length > 0, "fixture manifest declares supported legacy versions");
check(Array.isArray(manifest.versionAcceptance?.regressionOnly) && manifest.versionAcceptance.regressionOnly.length > 0, "fixture manifest declares regression-only versions");
check(manifest.versionAcceptance?.unsupportedFuture === true, "fixture manifest rejects undeclared future versions");
check(manifest.versionAcceptance?.omittedDefaultsTo === manifest.compatibilityLine, "fixture manifest declares the omitted-version default");
check(manifest.versionAcceptance?.parserDiagnosticCode === "UNSUPPORTED_SPEC_VERSION", "fixture manifest declares the parser diagnostic code");
check(manifest.semanticSerialization?.schema === "relgeo.resolved-scene", "fixture manifest declares the canonical semantic schema");
check(manifest.semanticSerialization?.schemaVersion === 1, "fixture manifest declares the canonical semantic schema version");
check(manifest.semanticSerialization?.compatibilityLine === manifest.compatibilityLine, "fixture manifest pins semantic serialization to the active compatibility line");
check(manifest.semanticSerialization?.numberPrecision === 12, "fixture manifest declares 12-decimal numeric normalization");
check(manifest.semanticSerialization?.negativeZero === 0, "fixture manifest declares negative-zero normalization");
check(manifest.semanticSerialization?.replayComparator === "@relgeo/core.compareResolvedSceneReplay", "fixture manifest declares the core replay comparator");
check(manifest.svgSemanticSerialization?.schema === "relgeo.svg-semantic", "fixture manifest declares the SVG semantic schema");
check(manifest.svgSemanticSerialization?.schemaVersion === 1, "fixture manifest declares the SVG semantic schema version");
check(manifest.svgSemanticSerialization?.compatibilityLine === manifest.compatibilityLine, "fixture manifest pins SVG semantics to the active compatibility line");
check(manifest.svgSemanticSerialization?.tolerance === 0.000001, "fixture manifest declares the SVG semantic tolerance");
check(manifest.svgSemanticSerialization?.semanticArrayOrder === "preserved", "fixture manifest preserves SVG semantic array order");
check(manifest.svgSemanticSerialization?.replayComparator === "@relgeo/renderer-svg.compareSVGSemanticReplay", "fixture manifest declares the SVG replay comparator");
check(manifest.svgSemanticSerialization?.numericComparison === "absolute-difference-within-tolerance", "fixture manifest declares tolerant numeric SVG comparison");
check(
  JSON.stringify(manifest.svgSemanticSerialization?.errorCodes) === JSON.stringify(["INVALID_SEMANTIC_PROJECTION", "INVALID_SEMANTIC_REPLAY"]),
  "fixture manifest declares stable SVG semantic error codes",
);
check(manifest.svgSemanticSerialization?.presentationBytes === "excluded-from-parity-contract", "fixture manifest excludes presentation bytes from SVG parity");
check(Array.isArray(manifest.fixtures) && manifest.fixtures.length === 54, "fixture manifest contains the expected 54-entry baseline set");

const fixtureIds = new Set();
const fixturePaths = new Set();
for (const fixture of manifest.fixtures ?? []) {
  check(!fixtureIds.has(fixture.id), `${fixture.id}: fixture id is unique`);
  check(!fixturePaths.has(fixture.path), `${fixture.id}: fixture path is unique`);
  check(["active", "supported-legacy", "invalid", "runtime-diagnostic", "runtime-error", "capability"].includes(fixture.status), `${fixture.id}: fixture status is recognized`);
  check(Array.isArray(fixture.surfaces) && fixture.surfaces.length > 0, `${fixture.id}: fixture declares at least one surface`);
  if (fixture.status === "active") {
    check(typeof fixture.expectedOutputPath === "string" && fixture.expectedOutputPath.length > 0, `${fixture.id}: active fixture declares a reviewable output snapshot`);
    check(typeof fixture.expectedResolvedPath === "string" && fixture.expectedResolvedPath.length > 0, `${fixture.id}: active fixture declares a reviewable resolved-scene snapshot`);
  }
  if (fixture.status === "invalid") {
    check(typeof fixture.expectedDiagnostic === "string" && fixture.expectedDiagnostic.length > 0, `${fixture.id}: invalid fixture declares an expected diagnostic`);
  }
  if (fixture.status === "runtime-diagnostic") {
    check(Array.isArray(fixture.expectedViolations) && fixture.expectedViolations.length > 0, `${fixture.id}: runtime-diagnostic fixture declares expected violations`);
    check(typeof fixture.expectedOutputPath === "string" && fixture.expectedOutputPath.length > 0, `${fixture.id}: runtime-diagnostic fixture declares a reviewable output snapshot`);
    check(typeof fixture.expectedResolvedPath === "string" && fixture.expectedResolvedPath.length > 0, `${fixture.id}: runtime-diagnostic fixture declares a reviewable resolved-scene snapshot`);
  }
  if (fixture.status === "runtime-error") {
    check(typeof fixture.expectedResolutionError === "string" && fixture.expectedResolutionError.length > 0, `${fixture.id}: runtime-error fixture declares an expected resolution error`);
  }
  if (fixture.status === "capability") {
    check(
      typeof fixture.expectedOutputPath === "string" && fixture.expectedOutputPath.length > 0,
      `${fixture.id}: capability candidate declares a reviewable output snapshot`,
    );
    check(
      typeof fixture.expectedResolvedPath === "string" && fixture.expectedResolvedPath.length > 0,
      `${fixture.id}: capability candidate declares a reviewable resolved-scene snapshot`,
    );
  }
  if (fixture.cliUnit !== undefined) {
    check(
      ["px", "mm", "cm", "m", "in", "ip"].includes(fixture.cliUnit),
      `${fixture.id}: CLI target unit is recognized`,
    );
  }
  fixtureIds.add(fixture.id);
  fixturePaths.add(fixture.path);
}

const activeFixtures = manifest.fixtures.filter((fixture) => fixture.status === "active");
check(activeFixtures.length >= 1, "fixture manifest has at least one active baseline fixture");
const invalidFixtures = manifest.fixtures.filter((fixture) => fixture.status === "invalid");
check(invalidFixtures.length === 12, "fixture manifest has the twelve invalid diagnostic fixtures");
const runtimeDiagnosticFixtures = manifest.fixtures.filter((fixture) => fixture.status === "runtime-diagnostic");
check(runtimeDiagnosticFixtures.length === 1, "fixture manifest has one runtime-diagnostic fixture");
const runtimeErrorFixtures = manifest.fixtures.filter((fixture) => fixture.status === "runtime-error");
check(runtimeErrorFixtures.length === 14, "fixture manifest has the fourteen active runtime-error fixtures");

for (const fixture of manifest.fixtures) {
  const fixturePath = resolve(root, manifest.fixtureRoot, fixture.path);
  let source;
  try {
    source = await readFile(fixturePath, "utf8");
  } catch (error) {
    check(false, `${fixture.id}: fixture source is readable (${error.message})`);
    continue;
  }

  if (fixture.status === "invalid") {
    const declaredVersion = source.match(/^version:\s*["']?([^"'\s]+)["']?/m)?.[1];
    check(declaredVersion === fixture.contractVersion, `${fixture.id}: declared contract version is ${fixture.contractVersion}`);

    let parseError;
    try {
      core.parseRelGeo(source, { mode: "validate" });
    } catch (error) {
      parseError = error;
    }
    check(Boolean(parseError), `${fixture.id}: parser rejects the invalid fixture`);
    check(parseError?.message.includes(fixture.expectedDiagnostic), `${fixture.id}: parser reports the expected diagnostic`);
    const coreContract = fixture.coreContract ?? {};
    const expectedCode = coreContract.code ?? coreContract.strictCode;
    const expectedPath = coreContract.path ?? coreContract.strictPath;
    if (expectedCode) check(parseError?.code === expectedCode, `${fixture.id}: parser emits structured code ${expectedCode}`);
    if (coreContract.phase) check(parseError?.phase === coreContract.phase, `${fixture.id}: parser emits phase ${coreContract.phase}`);
    if (expectedPath) check(parseError?.path === expectedPath, `${fixture.id}: parser emits path ${expectedPath}`);

    const diagnostics = new languageService.RelGeoLanguageService().getDiagnostics(source);
    const matchingDiagnostic = diagnostics.find((diagnostic) => diagnostic.message.includes(fixture.expectedDiagnostic));
    check(Boolean(matchingDiagnostic), `${fixture.id}: language service exposes the expected diagnostic`);
    if (expectedCode) check(matchingDiagnostic?.code === expectedCode, `${fixture.id}: language service preserves code ${expectedCode}`);
    if (fixture.surfaces?.includes("cli")) {
      const invalidCli = spawnSync(process.execPath, cliCompileArgs(fixturePath, fixture), {
        cwd: root,
        encoding: "utf8",
        env: process.env,
      });
      const invalidCliOutput = `${invalidCli.stdout}\n${invalidCli.stderr}`;
      check(invalidCli.status !== 0, `${fixture.id}: CLI rejects the invalid fixture`);
      check(
        invalidCliOutput.includes(fixture.expectedDiagnostic) || (expectedCode && invalidCliOutput.includes(expectedCode)),
        `${fixture.id}: CLI exposes the expected structured diagnostic`
      );
    }
    continue;
  }

  if (fixture.status === "runtime-error") {
    let runtimeErrorDoc;
    try {
      runtimeErrorDoc = core.parseRelGeo(source);
      check(String(runtimeErrorDoc.version) === fixture.contractVersion, `${fixture.id}: parsed contract version is ${fixture.contractVersion}`);
    } catch (error) {
      check(false, `${fixture.id}: parser accepts the structurally valid runtime-error fixture (${error.message})`);
      continue;
    }

    let resolutionError;
    try {
      core.resolveGeometry(runtimeErrorDoc);
    } catch (error) {
      resolutionError = error;
    }
    check(Boolean(resolutionError), `${fixture.id}: resolver rejects the runtime-error fixture`);
    check(resolutionError?.code === fixture.expectedResolutionError, `${fixture.id}: resolver reports ${fixture.expectedResolutionError}`);
    if (fixture.expectedResolutionErrorPath) {
      check(resolutionError?.path === fixture.expectedResolutionErrorPath, `${fixture.id}: resolver reports path ${fixture.expectedResolutionErrorPath}`);
    }
    if (fixture.expectedResolutionErrorPhase) {
      check(resolutionError?.phase === fixture.expectedResolutionErrorPhase, `${fixture.id}: resolver reports phase ${fixture.expectedResolutionErrorPhase}`);
    }

    const runtimeErrorService = new languageService.RelGeoLanguageService();
    check(runtimeErrorService.getDiagnostics(source).length === 0, `${fixture.id}: language service accepts the structurally valid runtime-error fixture`);
    check(runtimeErrorService.getSemanticTokens(source).length > 0, `${fixture.id}: language service emits semantic tokens for the runtime-error fixture`);

    const runtimeErrorCli = spawnSync(process.execPath, [...cliCompileArgs(fixturePath, fixture), "--diagnostics", "json"], {
      cwd: root,
      encoding: "utf8",
      env: process.env,
    });
    const runtimeErrorCliOutput = `${runtimeErrorCli.stdout}\n${runtimeErrorCli.stderr}`;
    check(runtimeErrorCli.status !== 0, `${fixture.id}: CLI rejects the runtime-error fixture`);
    check(runtimeErrorCliOutput.includes(fixture.expectedResolutionError), `${fixture.id}: CLI exposes ${fixture.expectedResolutionError}`);
    let cliDiagnostic;
    try {
      cliDiagnostic = JSON.parse(runtimeErrorCli.stderr.trim());
    } catch {
      // Report a failed structured diagnostic assertion below.
    }
    const expectedCliDiagnostic = resolutionError ? core.toDiagnostic(resolutionError) : null;
    check(cliDiagnostic?.code === expectedCliDiagnostic?.code, `${fixture.id}: CLI preserves resolver code`);
    check(cliDiagnostic?.phase === expectedCliDiagnostic?.phase, `${fixture.id}: CLI preserves normalized phase`);
    check(cliDiagnostic?.path === (expectedCliDiagnostic?.path ?? null), `${fixture.id}: CLI preserves resolver path`);
    continue;
  }

  let doc;
  let scene;
  try {
    doc = core.parseRelGeo(source, fixture.status === "active" ? { mode: "validate" } : undefined);
    scene = core.resolveGeometry(doc, fixture.status === "active" ? { mode: "validate" } : undefined);
    check(String(doc.version) === fixture.contractVersion, `${fixture.id}: parsed contract version is ${fixture.contractVersion}`);
    check(Object.keys(scene.objects ?? {}).length > 0, `${fixture.id}: resolver produces a non-empty scene`);
  } catch (error) {
    check(false, `${fixture.id}: parse and resolve succeed (${error.message})`);
    continue;
  }

  if (fixture.status === "runtime-diagnostic") {
    const expectedViolations = fixture.expectedViolations ?? [];
    check(scene.violations?.length === expectedViolations.length, `${fixture.id}: resolver reports the expected number of runtime violations`);
    for (const [index, expected] of expectedViolations.entries()) {
      const actual = scene.violations?.[index];
      check(actual?.type === expected.type, `${fixture.id}: runtime violation ${index + 1} has type ${expected.type}`);
      check(actual?.path === expected.path, `${fixture.id}: runtime violation ${index + 1} points to ${expected.path}`);
      if (typeof expected.minDeviation === "number") {
        check(typeof actual?.deviation === "number" && actual.deviation >= expected.minDeviation, `${fixture.id}: runtime violation ${index + 1} has the expected deviation`);
      }
    }

    const runtimeService = new languageService.RelGeoLanguageService();
    check(runtimeService.getDiagnostics(source).length === 0, `${fixture.id}: language service accepts the structurally valid runtime-diagnostic fixture`);
    check(runtimeService.getSemanticTokens(source).length > 0, `${fixture.id}: language service emits semantic tokens for the runtime-diagnostic fixture`);

    const runtimeSvg = renderer.renderToSVG(scene);
    check(runtimeSvg.startsWith("<svg"), `${fixture.id}: renderer emits SVG despite the runtime violation`);
    check(!/<script\b/i.test(runtimeSvg) && !/\son[a-z]+\s*=/i.test(runtimeSvg), `${fixture.id}: runtime-diagnostic SVG has no executable markup`);
    if (fixture.expectedOutputPath) {
      const expectedSvg = await readFile(resolve(root, manifest.fixtureRoot, fixture.expectedOutputPath), "utf8");
      check(normalizeReviewSvg(runtimeSvg) === normalizeReviewSvg(expectedSvg), `${fixture.id}: renderer output matches the runtime-diagnostic snapshot`);
    }
    if (fixture.expectedResolvedPath) {
      const expectedScene = JSON.parse(await readFile(resolve(root, manifest.fixtureRoot, fixture.expectedResolvedPath), "utf8"));
      checkResolvedSceneSnapshot(
        fixture.id,
        projectScene(scene),
        expectedScene,
        "runtime-diagnostic scene matches the semantic reviewable snapshot",
      );
    }

    const runtimeCli = spawnSync(process.execPath, cliCompileArgs(fixturePath, fixture), {
      cwd: root,
      encoding: "utf8",
      env: process.env,
    });
    check(runtimeCli.status === 0 && runtimeCli.stdout.trimEnd() === runtimeSvg, `${fixture.id}: CLI output exactly matches the runtime-diagnostic SVG`);
    continue;
  }

  if (fixture.status === "capability") {
    for (const objectId of fixture.expectedObjectIds ?? []) {
      check(Boolean(doc.objects?.[objectId]), `${fixture.id}: document contains ${objectId}`);
      check(Boolean(scene.objects?.[objectId]), `${fixture.id}: resolved scene contains ${objectId}`);
    }
    for (const [objectId, type] of Object.entries(fixture.expectedObjectTypes ?? {})) {
      check(doc.objects?.[objectId]?.type === type, `${fixture.id}: ${objectId} is a ${type}`);
    }

    const capabilitySvg = renderer.renderToSVG(scene);
    check(capabilitySvg.startsWith("<svg"), `${fixture.id}: renderer emits SVG`);
    check(!/<script\b/i.test(capabilitySvg) && !/\son[a-z]+\s*=/i.test(capabilitySvg), `${fixture.id}: rendered SVG has no executable markup`);
    if (fixture.expectedOutputPath) {
      await readFile(resolve(root, manifest.fixtureRoot, fixture.expectedOutputPath), "utf8");
    }
    if (fixture.expectedResolvedPath) {
      const expectedScene = JSON.parse(await readFile(resolve(root, manifest.fixtureRoot, fixture.expectedResolvedPath), "utf8"));
      checkSvgSemanticSnapshot(
        fixture.id,
        projectScene(scene),
        expectedScene,
        "renderer output matches the semantic reviewable snapshot",
      );
      checkResolvedSceneSnapshot(
        fixture.id,
        projectScene(scene),
        expectedScene,
        "resolved scene matches the semantic reviewable snapshot",
      );
    }

    const capabilityCli = spawnSync(process.execPath, cliCompileArgs(fixturePath, fixture), {
      cwd: root,
      encoding: "utf8",
      env: process.env,
    });
    check(capabilityCli.status === 0 && capabilityCli.stdout.trimEnd() === capabilitySvg, `${fixture.id}: CLI output exactly matches the capability SVG`);
    continue;
  }

  if (fixture.status !== "active") continue;

  for (const objectId of fixture.expectedObjectIds ?? []) {
    check(Boolean(doc.objects?.[objectId]), `${fixture.id}: document contains ${objectId}`);
    check(Boolean(scene.objects?.[objectId]), `${fixture.id}: resolved scene contains ${objectId}`);
  }
  for (const [objectId, type] of Object.entries(fixture.expectedObjectTypes ?? {})) {
    check(doc.objects?.[objectId]?.type === type, `${fixture.id}: ${objectId} is a ${type}`);
  }

  const svg = renderer.renderToSVG(scene);
  check(svg.startsWith("<svg"), `${fixture.id}: renderer emits SVG`);
  check(!/<script\b/i.test(svg) && !/\son[a-z]+\s*=/i.test(svg), `${fixture.id}: rendered SVG has no executable markup`);
  if (fixture.expectedOutputPath) {
    await readFile(resolve(root, manifest.fixtureRoot, fixture.expectedOutputPath), "utf8");
  }
  if (fixture.expectedResolvedPath) {
    const expectedScene = JSON.parse(await readFile(resolve(root, manifest.fixtureRoot, fixture.expectedResolvedPath), "utf8"));
    checkSvgSemanticSnapshot(
      fixture.id,
      projectScene(scene),
      expectedScene,
      "renderer output matches the semantic reviewable snapshot",
    );
    checkResolvedSceneSnapshot(
      fixture.id,
      projectScene(scene),
      expectedScene,
      "resolved scene matches the semantic reviewable snapshot",
    );
  }

  const replay = core.compareResolvedSceneReplay(
    core.serializeResolvedScene(scene),
    core.serializeResolvedScene(scene),
  );
  check(replay.equal, `${fixture.id}: canonical semantic serialization replays identically`);

  const service = new languageService.RelGeoLanguageService();
  const diagnostics = service.getDiagnostics(source);
  check(diagnostics.length === 0, `${fixture.id}: language service reports no diagnostics`);
  check(service.getSemanticTokens(source).length > 0, `${fixture.id}: language service emits semantic tokens`);

  const highlightedTree = fixtureTree("rg", source);
  const semanticLines = service.getSemanticTokens(source);
  remarkHighlight.remarkRelgeoHl({ languageService: service })(highlightedTree);
  const highlightedNode = highlightedTree.children[0];
  check(highlightedNode.data?.hName === "pre", `${fixture.id}: highlighting plugin emits pre surface`);
  check(highlightedNode.data?.hProperties?.["data-relgeo-kind"] === "highlight", `${fixture.id}: highlighting plugin marks its surface`);
  if (fixture.expectedHighlightSha256) {
    const actualHighlightSha256 = createHash("sha256").update(JSON.stringify(highlightedNode.data)).digest("hex");
    check(actualHighlightSha256 === fixture.expectedHighlightSha256, `${fixture.id}: serialized highlighting output matches the expected digest`);
  }
  if (fixture.expectedHighlightSnapshotPath) {
    const expectedHighlightSnapshot = await readFile(resolve(root, manifest.fixtureRoot, fixture.expectedHighlightSnapshotPath), "utf8");
    check(
      humanReadableHighlightSnapshot(source, semanticLines) === expectedHighlightSnapshot.trimEnd(),
      `${fixture.id}: human-readable highlighting snapshot matches`
    );
  }

  const previewTree = fixtureTree("relgeo", source);
  remarkPreview.remarkRelgeo()(previewTree);
  const previewNode = previewTree.children[0];
  if (fixture.coreContract?.hostileInputEscaped === true) {
    check(previewNode.data?.hName === "div", `${fixture.id}: hostile preview is isolated in a placeholder surface`);
    check(previewNode.data?.hProperties?.["data-relgeo-kind"] === "preview-error", `${fixture.id}: hostile preview is rejected with a classified surface`);
    const diagnostic = JSON.parse(previewNode.data?.hProperties?.["data-relgeo-diagnostic"] ?? "{}");
    check(diagnostic.code === "UNSAFE_PREVIEW_OUTPUT", `${fixture.id}: hostile preview reports UNSAFE_PREVIEW_OUTPUT`);
  } else {
    check(previewNode.data?.hName === "figure", `${fixture.id}: preview plugin emits accessible figure surface`);
    check(previewNode.data?.hProperties?.["data-relgeo-kind"] === "preview", `${fixture.id}: preview plugin renders successfully`);
    const previewImage = previewNode.data?.hChildren?.[0];
    const previewSource = previewImage?.properties?.src;
    if (typeof previewSource === "string" && previewSource.startsWith("data:image/svg+xml")) {
      const previewSvg = decodeURIComponent(previewSource.split(",", 2)[1]);
      const previewScene = core.compileRelGeo(source, { targetUnit: "px" });
      // remark-relgeo owns a preview boundary whose default is explicitly
      // ShadedView. Compare it with the same explicit renderer request rather
      // than the renderer's final-output default, RenderedView.
      const expectedPreviewSvg = renderer.renderToSVG(previewScene, {
        request: {
          mode: "ShadedView",
          preview: {
            mode: "ShadedView",
            screenSpace: {
              policy: "Static",
              strokeWidth: 2,
              helperStrokeWidth: 1,
              pointSize: 4,
              arrowheadSize: 8,
              markerSize: 6,
              // Editor controls are points; the renderer consumes CSS px.
              nonObjectTextSize: 8 * (96 / 72),
            },
            visibility: {
              roles: {
                point: true,
                final: true,
                construction: true,
                guide: true,
                centerline: true,
                hidden: true,
                section: true,
                cut: true,
                fold: true,
                dimension: true,
                annotation: true,
              },
              overlays: {
                enabled: false,
                anchors: false,
                labels: false,
                bounds: false,
                diagnostics: false,
              },
            },
            frame: { padding: 0 },
          },
        },
      });
      check(
        normalizePreviewSvg(previewSvg) === normalizePreviewSvg(expectedPreviewSvg),
        `${fixture.id}: Markdown preview image matches the preview pipeline semantic SVG`,
      );
    } else {
      check(false, `${fixture.id}: Markdown preview exposes a decodable SVG image`);
    }
  }

  const cli = spawnSync(process.execPath, cliCompileArgs(fixturePath, fixture), {
    cwd: root,
    encoding: "utf8",
    env: process.env,
  });
  const cliScene = core.compileRelGeo(source, { targetUnit: fixture.cliUnit ?? "px" });
  const cliSvg = renderer.renderToSVG(cliScene);
  check(cli.status === 0 && cli.stdout.trimEnd() === cliSvg.trimEnd(), `${fixture.id}: CLI output exactly matches the shared fixture SVG`);
}

const summary = {
  manifest: manifestPath.slice(root.length + 1),
  compatibilityLine: manifest.compatibilityLine,
  fixtures: manifest.fixtures.length,
  passed: results.filter(({ status }) => status === "PASS").length,
  failed: failures.length,
  failures,
};

console.log(`RelGeo conformance fixtures (${summary.compatibilityLine})`);
for (const result of results) console.log(`[${result.status}] ${result.message}`);
console.log(`summary: ${summary.passed} passed, ${summary.failed} failed across ${summary.fixtures} fixtures`);

process.exitCode = failures.length > 0 ? 1 : 0;
