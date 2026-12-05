#!/usr/bin/env node

import { execFileSync } from "node:child_process";
import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const fixturePath = resolve(root, "fixtures/visualization/editor-display-policy.v0.5.json");
const manifestPath = resolve(root, "fixtures/manifest.json");
const matrixPath = resolve(root, "docs/compatibility-matrix.json");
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
check(manifest.editorVisualizationContract?.compatibilityDisposition === "breaking-on-release-next-line-0.6", "fixture manifest records the pre-release compatibility disposition");

const pending = matrix.pendingContractChanges?.find((entry) => entry.id === "plan-17-editor-visualization-display-policy");
check(pending?.status === "amendment-pre-release", "compatibility matrix keeps the amendment pre-release");
check(pending?.classification === "breaking-on-release" && pending?.targetCompatibilityLine === "0.6", "compatibility matrix selects the next line for changed implicit defaults");
check(pending?.releaseBoundary?.activeV05ConsumersMayClaimAdoption === false, "compatibility matrix blocks premature v0.5 adoption claims");
check(pending?.migration?.required === true && pending.migration.actions.length >= 3, "compatibility matrix records an explicit migration audit");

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
check(compatibilityAudit.includes("breaking-on-release") && compatibilityAudit.includes("migration"), "compatibility audit records the amendment decision and migration evidence");

const expectedHashes = {
  "docs/plans/15-end-to-end-workflow-automation.md": "70bb358b8323bce2aba619249fbbc8456e0797e1",
  "docs/plans/16-global-scene-scale.md": "aac8038183b273db31bcb4bcf5bee06dee5608bb",
  "docs/plans/17-editor-visualization-and-display-controls.md": "272dd4664b8f0820450d7fda98406385293baeab",
  "docs/decisions/12-editor-visualization-display-policy.md": "f6e9c8437aa4a903ab52c0212ecdda6544e6f59b",
};
for (const [path, expected] of Object.entries(expectedHashes)) {
  const actual = execFileSync("git", ["hash-object", path], { cwd: root, encoding: "utf8" }).trim();
  check(actual === expected, `${path} protected hash remains unchanged`);
}

if (failures.length > 0) {
  console.error(`\nEditor visualization contract checks failed (${failures.length}).`);
  process.exitCode = 1;
} else {
  console.log("\nEditor visualization contract checks passed: fixture, spec amendment, compatibility disposition, and protected invariants are aligned.");
}
