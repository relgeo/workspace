#!/usr/bin/env node

import { execFileSync } from "node:child_process";
import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const fixturePath = resolve(root, "fixtures/visualization/editor-display-policy.v0.5.json");
const manifestPath = resolve(root, "fixtures/manifest.json");
const matrixPath = resolve(root, "docs/compatibility-matrix.json");
const scopeFreezePath = resolve(root, "docs/evidence/plan-17-scope-freeze-2026-12-05.json");
const sourcePaths = {
  roles: resolve(root, "spec/id/presentation/24-drawing-roles.md"),
  point: resolve(root, "spec/id/geometry/14-geometry-objects.md"),
  views: resolve(root, "spec/id/presentation/25-views-sheets.md"),
  metadata: resolve(root, "spec/id/presentation/26-metadata.md"),
  scene: resolve(root, "spec/id/core/03-scene.md"),
  presentationIndex: resolve(root, "spec/id/presentation/README.md"),
  specIndex: resolve(root, "spec/id/README.md"),
  summary: resolve(root, "spec/id/appendix/27-summary.md"),
  compatibilityAudit: resolve(root, "docs/compatibility-behavior-audit.md"),
};

const [fixtureSource, manifestSource, matrixSource, ...specSources] = await Promise.all([
  readFile(fixturePath, "utf8"),
  readFile(manifestPath, "utf8"),
  readFile(matrixPath, "utf8"),
  ...Object.values(sourcePaths).map((path) => readFile(path, "utf8")),
]);
const scopeFreeze = JSON.parse(await readFile(scopeFreezePath, "utf8"));
const fixture = JSON.parse(fixtureSource);
const manifest = JSON.parse(manifestSource);
const matrix = JSON.parse(matrixSource);
const [roles, point, views, metadata, scene, presentationIndex, specIndex, summary, compatibilityAudit] = specSources;
const failures = [];

function check(condition, message) {
  if (condition) console.log(`[PASS] ${message}`);
  else {
    failures.push(message);
    console.log(`[FAIL] ${message}`);
  }
}

function caseById(id) {
  return fixture.cases.find((entry) => entry.id === id);
}

function hasAll(values, haystack) {
  return values.every((value) => haystack.includes(value));
}

const expectedSourceAnchors = [
  "docs/plans/17-editor-visualization-and-display-controls.md",
  "docs/decisions/12-editor-visualization-display-policy.md",
];
const expectedPointShapes = ["dot", "cross", "plus", "circle", "square", "diamond"];

check(fixture.schemaVersion === 1, "display-policy fixture schema version is supported");
check(fixture.compatibilityLine === "0.5", "display-policy fixture stays on the current 0.5 source line");
check(JSON.stringify(fixture.sourceAnchors) === JSON.stringify(expectedSourceAnchors), "fixture retains both exact Plan 17 and Decision 12 anchors");
check(Array.isArray(fixture.cases) && fixture.cases.length === 8, "display-policy fixture contains all eight contract cases");
check(manifest.editorVisualizationContract?.path === "visualization/editor-display-policy.v0.5.json", "fixture manifest points to the display-policy fixture");
check(manifest.editorVisualizationContract?.compatibilityDisposition === "pre-adoption-default-refinement-same-line-0.5", "fixture manifest records the pre-adoption 0.5 compatibility disposition");

const pending = matrix.pendingContractChanges?.find((entry) => entry.id === "plan-17-editor-visualization-display-policy");
check(pending?.status === "amendment-pre-release", "compatibility matrix keeps the amendment pre-release");
check(pending?.classification === "pre-adoption-default-refinement" && pending?.targetCompatibilityLine === "0.5", "compatibility matrix keeps pre-adoption presentation defaults on line 0.5");
check(matrix.policy?.preAdoptionDefaultRefinement?.compatibilityLineChange === false, "matrix allows pre-adoption presentation refinements without a compatibility-line bump");
check(matrix.policy?.bumpPolicy?.["pre-adoption-default-refinement"]?.sameCompatibilityLine === true, "release bump policy keeps pre-adoption refinements on the same compatibility line");
check(matrix.policy?.releaseDecision?.allowedContractChanges?.includes("pre-adoption-default-refinement"), "release records accept the pre-adoption refinement classification");
check(pending?.releaseBoundary?.activeV05ConsumersMayClaimAdoption === false, "compatibility matrix blocks premature v0.5 adoption claims");
check(pending?.migration?.required === false && pending.migration.actions.some((action) => action.includes("No bulk migration")), "compatibility matrix waives bulk user migration while there are no adopting users");

const roleCase = caseById("role-default-target");
check(roleCase?.defaultHiddenRoles?.includes("guide") && roleCase?.defaultHiddenObjectKinds?.includes("point"), "fixture sets guide and point hidden in target output defaults");
check(roleCase?.defaultVisibleRoles?.includes("hidden") && roleCase?.defaultVisibleRoles?.includes("dimension"), "fixture keeps hidden-line and authored dimensions visible");

const visibleCase = caseById("explicit-visible-overrides-consumer");
check(JSON.stringify(visibleCase?.precedence) === JSON.stringify(["dsl.visible", "view.role-filter-and-consumer-config", "role-default"]), "fixture pins DSL visible precedence over filters and consumer config");
check(visibleCase?.perObjectConsumerConfig === false && visibleCase?.targetBoundary === "visible-true-does-not-add-object-outside-selected-scene-view-sheet", "fixture keeps consumer visibility global/category-only and target-bounded");

const hiddenCase = caseById("hidden-role-remains-rendered");
check(hiddenCase?.rendered === true && hiddenCase?.differentFrom === "meta.visible=false", "fixture distinguishes rendered hidden-line from visibility-off");

const pointCase = caseById("point-is-document-content");
check(JSON.stringify(pointCase?.pointShapeValues) === JSON.stringify(expectedPointShapes), "fixture covers every normative pointShape value");
check(pointCase?.pointShapeOwner === "dsl.geometry.point" && pointCase?.pointSizeOwner === "PreviewConfig", "fixture separates authored point shape from screen-space point size");

const strokeCase = caseById("authored-stroke-unit-and-scale");
check(strokeCase?.strokeWidthType === "contextual-length" && strokeCase?.unitlessUses === "scene.unit", "fixture pins authored stroke unit semantics");
check(strokeCase?.expectedOutputWidth === "1mm" && strokeCase?.invariant.includes("does not change"), "fixture pins authored stroke invariance across scene and view scale");

const exportCase = caseById("export-config-precedence");
check(JSON.stringify(exportCase?.precedence) === JSON.stringify(["dsl-explicit", "ExportConfig-omitted-dsl-fields", "selected-standard-or-spec-renderer-default"]), "fixture pins ExportConfig precedence after explicit DSL");
check(exportCase?.previewPreferenceInput === false && exportCase?.partialOutput === false, "fixture prevents preview preference leakage and partial export");

const previewCase = caseById("preview-screen-space-policy");
check(previewCase?.persistedToDsl === false && previewCase?.doesNotMutate?.includes("geometry"), "fixture keeps screen-space preference outside DSL and geometry mutation");

check(hasAll(expectedPointShapes, point), "normative geometry spec lists all pointShape values");
check(roles.includes("meta.visible") && roles.includes("RenderedView") && roles.includes("ExportConfig"), "normative role spec contains explicit-visible and consumer precedence");
check(roles.includes("hidden-line") && roles.includes("meta.visible: false"), "normative role spec preserves hidden-line meaning");
check(metadata.includes("contextual `length`") && metadata.includes("scene.unit") && metadata.includes("ExportConfig"), "normative metadata spec contains authored stroke unit and export boundary");
check(views.includes("meta.visible: true") && views.includes("meta.visible: false") && views.includes("filter.roles"), "normative view spec contains target visibility precedence");
check(scene.includes("scene.scale") && (scene.includes("resolved geometry") || scene.includes("world-space geometry")) && (scene.includes("view.scale") || scene.includes("views.<id>.scale")), "Plan 16 scene-scale contract remains referenced without reinterpretation");
check(presentationIndex.includes("PreviewConfig") && presentationIndex.includes("authored stroke"), "presentation catalog cross-references the display amendment");
check(specIndex.includes("editor-display-policy.v0.5.json") && specIndex.includes("scene.scale"), "spec catalog cross-references the fixture and preserved scale contract");
check(summary.includes("ExportConfig") && summary.includes("point"), "spec summary records the display and point-content distinction");
check(compatibilityAudit.includes("pre-adoption-default-refinement") && compatibilityAudit.includes("No bulk user migration"), "compatibility audit records the pre-adoption disposition and its adoption boundary");

const protectedHashes = scopeFreeze.forbiddenPaths?.protectedHashes ?? {};
const approvedFollowUpHashes = Object.assign(
  {},
  ...(scopeFreeze.scopeAmendments ?? []).map((amendment) => amendment.approvedPaths ?? {}),
);
for (const [path, expected] of Object.entries(protectedHashes)) {
  const actual = execFileSync("git", ["hash-object", path], { cwd: root, encoding: "utf8" }).trim();
  check(actual === (approvedFollowUpHashes[path] ?? expected), `${path} protected or owner-authorized hash matches the scope-freeze evidence`);
}

if (failures.length > 0) {
  console.error(`\nEditor visualization contract checks failed (${failures.length}).`);
  process.exitCode = 1;
} else {
  console.log("\nEditor visualization contract checks passed: fixture, spec amendment, compatibility disposition, and protected invariants are aligned.");
}
