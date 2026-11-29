#!/usr/bin/env node

import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const graphPath = path.join(root, "docs", "repository-dependency-graph.json");
const graph = JSON.parse(fs.readFileSync(graphPath, "utf8"));
const failures = [];
const checks = [];

function check(label, passed, detail) {
  checks.push({ label, passed, detail });
  if (!passed) failures.push({ label, detail });
}

function repositoryRoot(repositoryId) {
  const node = nodesById.get(repositoryId);
  return node ? path.resolve(root, node.path) : null;
}

function readGitmodules() {
  const source = fs.readFileSync(path.join(root, ".gitmodules"), "utf8");
  const paths = [];
  let current = false;
  for (const line of source.split(/\r?\n/)) {
    if (/^\[submodule ".+"\]$/.test(line)) {
      current = true;
      continue;
    }
    const match = line.match(/^\s*path\s*=\s*(.+)$/);
    if (match && current) paths.push(match[1].trim());
  }
  return paths;
}

const nodes = Array.isArray(graph.nodes) ? graph.nodes : [];
const edges = Array.isArray(graph.edges) ? graph.edges : [];
const nodesById = new Map(nodes.map((node) => [node.id, node]));
const nodePackageNames = new Map();

check("schema", graph.schemaVersion === 1 && graph.contract === "relgeo-repository-dependency-graph-v1", `${graph.contract ?? "missing"}/v${graph.schemaVersion ?? "?"}`);
check("node IDs unique", nodesById.size === nodes.length, `${nodesById.size}/${nodes.length}`);

const registeredPaths = readGitmodules().sort();
const graphChildPaths = nodes.filter((node) => node.id !== "workspace").map((node) => node.path).sort();
check("nodes match .gitmodules", JSON.stringify(registeredPaths) === JSON.stringify(graphChildPaths), `registered=${registeredPaths.length}, graph=${graphChildPaths.length}`);

for (const node of nodes) {
  check(`${node.id}: repository path exists`, Boolean(node.path) && fs.existsSync(repositoryRoot(node.id)), node.path ?? "missing path");
  if (!node.repository || !node.kind) check(`${node.id}: metadata complete`, false, "repository and kind are required");

  const packagePath = path.join(repositoryRoot(node.id) ?? root, "package.json");
  if (fs.existsSync(packagePath)) {
    const pkg = JSON.parse(fs.readFileSync(packagePath, "utf8"));
    nodePackageNames.set(pkg.name, node.id);
  }
}

const edgeKeys = new Set();
const declaredNpmEdges = new Set();
for (const edge of edges) {
  const edgeKey = `${edge.from}\0${edge.to}\0${edge.type}\0${edge.manifest?.package ?? ""}`;
  check(`${edge.from}->${edge.to}: endpoints`, nodesById.has(edge.from) && nodesById.has(edge.to), edge.type ?? "missing type");
  check(`${edge.from}->${edge.to}: impact policy`, Array.isArray(edge.onChange) && edge.onChange.length > 0, "onChange must be a non-empty list");
  check(`${edge.from}->${edge.to}: unique edge`, !edgeKeys.has(edgeKey), edgeKey.replaceAll("\0", "/"));
  edgeKeys.add(edgeKey);

  const evidence = Array.isArray(edge.evidence) ? edge.evidence : [];
  check(`${edge.from}->${edge.to}: evidence present`, evidence.length > 0, edge.type ?? "missing evidence");
  for (const item of evidence) {
    const base = repositoryRoot(item.repository);
    const evidencePath = base && item.path ? path.resolve(base, item.path) : null;
    const contained = evidencePath && (evidencePath === base || evidencePath.startsWith(base + path.sep));
    check(`${edge.from}->${edge.to}: evidence exists`, Boolean(contained && fs.existsSync(evidencePath)), `${item.repository ?? "?"}/${item.path ?? "?"}`);
  }

  if (edge.manifest) {
    const consumer = nodesById.get(edge.manifest.repository);
    const manifestFile = consumer && path.join(repositoryRoot(consumer.id), "package.json");
    const pkg = manifestFile && fs.existsSync(manifestFile)
      ? JSON.parse(fs.readFileSync(manifestFile, "utf8"))
      : null;
    const dependency = pkg?.[edge.manifest.field]?.[edge.manifest.package];
    check(`${edge.from}->${edge.to}: declared package edge`, Boolean(dependency), `${edge.manifest.repository}/${edge.manifest.field}/${edge.manifest.package}`);
    check(`${edge.from}->${edge.to}: package identity`, nodePackageNames.get(edge.manifest.package) === edge.from, `${edge.manifest.package} maps to ${nodePackageNames.get(edge.manifest.package) ?? "no registered repository"}`);
    declaredNpmEdges.add(`${edge.manifest.repository}\0${edge.manifest.package}`);
  }
}

for (const node of nodes) {
  const packagePath = path.join(repositoryRoot(node.id) ?? root, "package.json");
  if (!fs.existsSync(packagePath)) continue;
  const pkg = JSON.parse(fs.readFileSync(packagePath, "utf8"));
  for (const field of ["dependencies", "peerDependencies", "devDependencies", "optionalDependencies"]) {
    for (const dependencyName of Object.keys(pkg[field] ?? {})) {
      if (!dependencyName.startsWith("@relgeo/")) continue;
      const edgeKey = `${node.id}\0${dependencyName}`;
      const registered = declaredNpmEdges.has(edgeKey);
      check(`${node.id}: graph covers ${field} ${dependencyName}`, registered, registered ? "registered" : "missing dependency edge");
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
      if (!reached.has(edge.to)) {
        reached.add(edge.to);
        moved = true;
      }
    }
  }
  impact = {
    changed,
    impactedRepositories: [...reached].filter((id) => !changed.includes(id)),
    actions: [...new Set([...applicableEdges].flatMap((index) => edges[index].onChange))].sort(),
    edges: [...applicableEdges].map((index) => edges[index]),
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

if (process.argv.includes("--json")) {
  process.stdout.write(JSON.stringify(report, null, 2) + "\n");
} else {
  console.log(`Repository dependency graph: ${report.ok ? "PASS" : "FAIL"} (${report.summary.passed}/${report.summary.checks})`);
  for (const failure of failures) console.log(`[FAIL] ${failure.label} — ${failure.detail}`);
  if (impact) console.log(`Impact: ${impact.impactedRepositories.join(", ") || "none"}; actions=${impact.actions.join(", ")}`);
}

process.exitCode = report.ok ? 0 : 1;
