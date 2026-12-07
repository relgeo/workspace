#!/usr/bin/env node

import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { updateRepositoryDependencyGraphProjection } from "./lib/repository-dependency-graph-mermaid.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const graphPath = path.join(root, "docs", "repository-dependency-graph.json");
const markdownPath = path.join(root, "docs", "REPOSITORY-DEPENDENCY-GRAPH.md");
const graph = JSON.parse(await fs.readFile(graphPath, "utf8"));
const markdown = await fs.readFile(markdownPath, "utf8");
const updated = updateRepositoryDependencyGraphProjection(markdown, graph);

if (updated === markdown) {
  console.log("Repository dependency graph Mermaid projection is already current.");
} else {
  await fs.writeFile(markdownPath, updated);
  console.log("Updated generated Mermaid projection in docs/REPOSITORY-DEPENDENCY-GRAPH.md.");
}
