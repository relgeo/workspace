#!/usr/bin/env node

import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import { isRepositoryDependencyGraphProjectionCurrent } from "./lib/repository-dependency-graph-mermaid.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const graph = JSON.parse(fs.readFileSync(path.join(root, "docs", "repository-dependency-graph.json"), "utf8"));
const failures = [];
const checks = [];
function check(label, passed, detail) {
  checks.push({ label, passed, detail });
  if (!passed) failures.push({ label, detail });
}
const nodes = Array.isArray(graph.nodes) ? graph.nodes : [];
const edges = Array.isArray(graph.edges) ? graph.edges : [];
const nodesById = new Map(nodes.map((node) => [node.id, node]));
const nodePackageNames = new Map();
function repositoryRoot(id) {
  const node = nodesById.get(id);
  return node ? path.resolve(root, node.path) : null;
}
function readGitmodules() {
  const source = fs.readFileSync(path.join(root, ".gitmodules"), "utf8");
  const paths = [];
  let current = false;
  for (const line of source.split(/\r?\n/)) {
    if (/^\[submodule ".+"\]$/.test(line)) { current = true; continue; }
    const match = line.match(/^\s*path\s*=\s*(.+)$/);
    if (match && current) paths.push(match[1].trim());
  }
  return paths;
}
function listWorkflowFiles(node) {
  const directory = path.join(repositoryRoot(node.id) || root, ".github", "workflows");
  if (!fs.existsSync(directory)) return [];
  return fs.readdirSync(directory, { withFileTypes: true })
    .filter((entry) => entry.isFile() && /\.ya?ml$/i.test(entry.name))
    .map((entry) => path.join(directory, entry.name));
}
function externalWorkflowRepositoryReferences(source) {
  const lines = source.split(/\r?\n/);
  const references = [];
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    const directStep = line.match(/^(\s*)-\s+uses:\s*actions\/(checkout|download-artifact)@/);
    const usesStep = line.match(/^(\s*)uses:\s*actions\/(checkout|download-artifact)@/);
    const action = directStep?.[2] || usesStep?.[2];
    if (!action) continue;

    let stepIndent;
    if (directStep) stepIndent = directStep[1].length;
    else {
      const usesIndent = usesStep[1].length;
      for (let prior = index - 1; prior >= 0; prior -= 1) {
        const item = lines[prior].match(/^(\s*)-\s+/);
        if (item && item[1].length < usesIndent) {
          stepIndent = item[1].length;
          break;
        }
      }
    }
    if (stepIndent === undefined) continue;

    let end = index + 1;
    for (; end < lines.length; end += 1) {
      const nextStep = lines[end].match(/^(\s*)-\s+/);
      if (nextStep && nextStep[1].length === stepIndent) break;
    }
    for (let property = index + 1; property < end; property += 1) {
      const repository = lines[property].match(/^\s*repository:\s*["']?relgeo\/([^"'\s#]+)["']?\s*(?:#.*)?$/);
      if (repository) references.push({ action, repository: "relgeo/" + repository[1] });
    }
  }
  return references;
}
function workflowDispatchRepositoryReferences(source) {
  const references = [];
  const dispatch = /github\.rest\.repos\.createDispatchEvent\(\s*\{\s*owner:\s*["']relgeo["']\s*,\s*repo:\s*["']([^"']+)["']\s*,\s*event_type:\s*["']([^"']+)["']/g;
  for (const match of source.matchAll(dispatch)) {
    references.push({ action: "repository-dispatch", repository: "relgeo/" + match[1], event: match[2] });
  }
  return references;
}
check("schema", graph.schemaVersion === 1 && graph.contract === "relgeo-repository-dependency-graph-v1", String(graph.contract || "missing") + "/v" + String(graph.schemaVersion || "?"));
check("node IDs unique", nodesById.size === nodes.length, nodesById.size + "/" + nodes.length);
const registeredPaths = readGitmodules().sort();
const graphChildPaths = nodes.filter((node) => node.id !== "workspace").map((node) => node.path).sort();
check("nodes match .gitmodules", JSON.stringify(registeredPaths) === JSON.stringify(graphChildPaths), "registered=" + registeredPaths.length + ", graph=" + graphChildPaths.length);
const graphMarkdown = fs.readFileSync(path.join(root, "docs", "REPOSITORY-DEPENDENCY-GRAPH.md"), "utf8");
check("generated Mermaid projection synchronized", isRepositoryDependencyGraphProjectionCurrent(graphMarkdown, graph), "run pnpm run dependency:graph:render to refresh it");
for (const node of nodes) {
  check(node.id + ": repository path exists", Boolean(node.path) && fs.existsSync(repositoryRoot(node.id)), node.path || "missing path");
  if (!node.repository || !node.kind) check(node.id + ": metadata complete", false, "repository and kind are required");
  const packagePath = path.join(repositoryRoot(node.id) || root, "package.json");
  if (fs.existsSync(packagePath)) nodePackageNames.set(JSON.parse(fs.readFileSync(packagePath, "utf8")).name, node.id);
}
const repositoryIds = new Map(nodes.map((node) => [node.repository, node.id]));
for (const node of nodes) {
  for (const workflowFile of listWorkflowFiles(node)) {
    const workflowPath = path.relative(repositoryRoot(node.id), workflowFile).split(path.sep).join("/");
    const source = fs.readFileSync(workflowFile, "utf8");
    const references = [
      ...externalWorkflowRepositoryReferences(source),
      ...workflowDispatchRepositoryReferences(source),
    ];
    for (const reference of references) {
      const targetId = repositoryIds.get(reference.repository);
      const label = node.id + ": workflow repository reference " + reference.repository +
        (reference.event ? " (" + reference.event + ")" : "");
      check(label + " is registered", Boolean(targetId), reference.repository + " in " + workflowPath);
      if (!targetId || targetId === node.id) continue;
      const expectedDirection = reference.action === "download-artifact"
        ? (edge) => edge.from === targetId && edge.to === node.id
        : reference.action === "repository-dispatch"
          ? (edge) => edge.from === node.id && edge.to === targetId
        : (edge) => (edge.from === targetId && edge.to === node.id) || (edge.from === node.id && edge.to === targetId);
      const matchingEdges = edges.filter(expectedDirection);
      check(label + " has a graph edge", matchingEdges.length > 0, workflowPath);
      check(label + " cites its workflow evidence", matchingEdges.some((edge) =>
        (edge.evidence || []).some((item) => item.repository === node.id && item.path === workflowPath)), workflowPath);
      if (reference.event) {
        check(label + " records its event type", matchingEdges.some((edge) =>
          (edge.events || []).includes(reference.event)), reference.event);
      }
    }
  }
}
const edgeKeys = new Set();
const declaredNpmEdges = new Set();
for (const edge of edges) {
  const edgeKey = [edge.from, edge.to, edge.type, edge.manifest && edge.manifest.package || ""].join("/");
  check(edge.from + "->" + edge.to + ": endpoints", nodesById.has(edge.from) && nodesById.has(edge.to), edge.type || "missing type");
  check(edge.from + "->" + edge.to + ": impact policy", Array.isArray(edge.onChange) && edge.onChange.length > 0, "onChange must be a non-empty list");
  check(edge.from + "->" + edge.to + ": unique edge", !edgeKeys.has(edgeKey), edgeKey);
  edgeKeys.add(edgeKey);
  const evidence = Array.isArray(edge.evidence) ? edge.evidence : [];
  check(edge.from + "->" + edge.to + ": evidence present", evidence.length > 0, edge.type || "missing evidence");
  for (const item of evidence) {
    const base = repositoryRoot(item.repository);
    const evidencePath = base && item.path ? path.resolve(base, item.path) : null;
    const contained = evidencePath && (evidencePath === base || evidencePath.startsWith(base + path.sep));
    check(edge.from + "->" + edge.to + ": evidence exists", Boolean(contained && fs.existsSync(evidencePath)), (item.repository || "?") + "/" + (item.path || "?"));
  }
  if (edge.manifest) {
    const consumer = nodesById.get(edge.manifest.repository);
    const manifestFile = consumer && path.join(repositoryRoot(consumer.id), "package.json");
    const pkg = manifestFile && fs.existsSync(manifestFile) ? JSON.parse(fs.readFileSync(manifestFile, "utf8")) : null;
    const dependency = pkg && pkg[edge.manifest.field] && pkg[edge.manifest.field][edge.manifest.package];
    check(edge.from + "->" + edge.to + ": declared package edge", Boolean(dependency), edge.manifest.repository + "/" + edge.manifest.field + "/" + edge.manifest.package);
    check(edge.from + "->" + edge.to + ": package identity", nodePackageNames.get(edge.manifest.package) === (edge.from === edge.manifest.repository ? edge.to : edge.from), edge.manifest.package + " maps to " + (nodePackageNames.get(edge.manifest.package) || "no registered repository"));
    declaredNpmEdges.add(edge.manifest.repository + "\0" + edge.manifest.package);
  }
}
for (const node of nodes) {
  const packagePath = path.join(repositoryRoot(node.id) || root, "package.json");
  if (!fs.existsSync(packagePath)) continue;
  const pkg = JSON.parse(fs.readFileSync(packagePath, "utf8"));
  for (const field of ["dependencies", "peerDependencies", "devDependencies", "optionalDependencies"]) {
    for (const dependencyName of Object.keys(pkg[field] || {})) {
      if (!dependencyName.startsWith("@relgeo/")) continue;
      const registered = declaredNpmEdges.has(node.id + "\0" + dependencyName);
      check(node.id + ": graph covers " + field + " " + dependencyName, registered, registered ? "registered" : "missing dependency edge");
    }
  }
}
const requested = process.argv.find((argument) => argument.startsWith("--changed="));
let impact = null;
if (requested) {
  const changed = requested.slice("--changed=".length).split(",").map((item) => item.trim()).filter(Boolean);
  const unknown = changed.filter((id) => !nodesById.has(id));
  check("changed repositories known", unknown.length === 0, unknown.join(", ") || changed.join(", "));
  const reached = new Set(changed.filter((id) => nodesById.has(id)));
  const applicableEdges = new Set();
  let moved = true;
  while (moved) {
    moved = false;
    for (const [index, edge] of edges.entries()) {
      if (!reached.has(edge.from)) continue;
      applicableEdges.add(index);
      if (!reached.has(edge.to)) { reached.add(edge.to); moved = true; }
    }
  }
  impact = {
    changed,
    impactedRepositories: Array.from(reached).filter((id) => !changed.includes(id)),
    actions: Array.from(new Set(Array.from(applicableEdges).flatMap((index) => edges[index].onChange))).sort(),
    edges: Array.from(applicableEdges).map((index) => edges[index]),
  };
}
const report = {
  schemaVersion: 1,
  contract: "repository-dependency-graph-check-v1",
  ok: failures.length === 0,
  summary: { checks: checks.length, passed: checks.length - failures.length, failed: failures.length },
  checks,
  failures,
  ...(impact ? { impact } : {}),
};
if (process.argv.includes("--json")) process.stdout.write(JSON.stringify(report, null, 2) + "\n");
else {
  console.log("Repository dependency graph: " + (report.ok ? "PASS" : "FAIL") + " (" + report.summary.passed + "/" + report.summary.checks + ")");
  for (const failure of failures) console.log("[FAIL] " + failure.label + " — " + failure.detail);
  if (impact) console.log("Impact: " + (impact.impactedRepositories.join(", ") || "none") + "; actions=" + impact.actions.join(", "));
}
process.exitCode = report.ok ? 0 : 1;
