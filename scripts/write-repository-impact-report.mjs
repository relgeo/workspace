#!/usr/bin/env node

import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const graph = JSON.parse(readFileSync(path.join(root, "docs/repository-dependency-graph.json"), "utf8"));
const baseRevision = process.env.BASE_REVISION?.trim() || "";
const headRevision = process.env.HEAD_REVISION?.trim() || "HEAD";
const outputArgument = process.argv.find((argument) => argument.startsWith("--output="));
const outputPath = outputArgument ? path.resolve(root, outputArgument.slice("--output=".length)) : null;

function git(args) {
  return execFileSync("git", args, { cwd: root, encoding: "utf8" }).trim();
}

let changedPaths = [];
let allNodesFallback = false;
if (!baseRevision || !/^[0-9a-f]{40}$/i.test(baseRevision)) {
  allNodesFallback = true;
} else {
  try {
    try {
      git(["cat-file", "-e", `${baseRevision}^{commit}`]);
    } catch {
      git(["fetch", "--no-tags", "--depth=1", "origin", baseRevision]);
    }
    changedPaths = git(["diff", "--name-only", baseRevision, headRevision])
      .split("\n").filter(Boolean);
  } catch (error) {
    allNodesFallback = true;
    changedPaths = [`diff-unavailable:${error.message}`];
  }
}

const nodeByPath = new Map(graph.nodes.filter((node) => node.id !== "workspace").map((node) => [node.path, node.id]));
const changedNodes = new Set();
const metadataPaths = [];
const rootMetadataRules = [
  { pattern: /^\.github\//, kind: "automation" },
  { pattern: /^docs\/plans\/[^/]+\.md$/, kind: "planning" },
  { pattern: /^docs\/decisions\/[^/]+\.md$/, kind: "planning" },
  { pattern: /^docs\/capability-map\/proposals\/[^/]+\.json$/, kind: "evidence" },
  { pattern: /^docs\/capability-map\/cross-repository\/evidence-(?:bindings\.json|proposal\.md)$/, kind: "evidence" },
  { pattern: /^docs\/evidence\/ledger\/(?:README\.md|[^/]+\.json)$/, kind: "evidence" },
];
for (const changedPath of changedPaths) {
  const childPath = [...nodeByPath.keys()]
    .filter((candidate) => changedPath === candidate || changedPath.startsWith(`${candidate}/`))
    .sort((a, b) => b.length - a.length)[0];
  const rootMetadata = childPath ? null : rootMetadataRules.find((rule) => rule.pattern.test(changedPath));
  if (rootMetadata) {
    metadataPaths.push({ path: changedPath, kind: rootMetadata.kind });
    continue;
  }
  changedNodes.add(childPath ? nodeByPath.get(childPath) : "workspace");
}
if (allNodesFallback) {
  for (const node of graph.nodes) changedNodes.add(node.id);
}

const changed = [...changedNodes].sort();
const checkArgs = ["scripts/check-repository-dependency-graph.mjs", `--changed=${changed.join(",")}`, "--json"];
let checkReport;
try {
  checkReport = JSON.parse(execFileSync(process.execPath, checkArgs, { cwd: root, encoding: "utf8" }));
} catch (error) {
  const stdout = error.stdout?.toString() || "";
  try {
    checkReport = JSON.parse(stdout);
  } catch {
    throw new Error(`Dependency graph checker did not return JSON: ${error.message}`);
  }
}

const report = {
  schemaVersion: 1,
  contract: "relgeo-repository-impact-report-v1",
  baseRevision: baseRevision || null,
  headRevision,
  changedPaths,
  metadataPaths,
  changedNodes: changed,
  impactScope: changed.length > 0 ? "product-graph" : metadataPaths.length > 0 ? "metadata-only" : "no-resolved-product-paths",
  usedFullGraphFallback: allNodesFallback,
  graphCheck: checkReport,
};

if (outputPath) {
  mkdirSync(path.dirname(outputPath), { recursive: true });
  writeFileSync(outputPath, `${JSON.stringify(report, null, 2)}\n`);
}
process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
if (!checkReport.ok) process.exitCode = 1;
