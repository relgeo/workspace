#!/usr/bin/env node

import fs from "node:fs/promises";
import path from "node:path";
import process from "node:process";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

export function compareRepositoryScope(expectedRepositories, actualRepositories) {
  const expected = [...new Set(expectedRepositories)].sort();
  const actual = [...new Set(actualRepositories)].sort();
  return {
    matches: expected.length === actual.length && expected.every((name, index) => name === actual[index]),
    expected,
    actual,
    missing: expected.filter((name) => !actual.includes(name)),
    unexpected: actual.filter((name) => !expected.includes(name)),
  };
}

export async function listInstallationRepositories(fetchImpl, token) {
  if (!token) throw new Error("RELGEO_APP_INSTALLATION_TOKEN is required");
  const repositories = [];
  let url = "https://api.github.com/installation/repositories?per_page=100";

  while (url) {
    const response = await fetchImpl(url, {
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: `Bearer ${token}`,
        "X-GitHub-Api-Version": "2026-03-10",
      },
    });
    if (!response.ok) {
      throw new Error(`GitHub installation repository audit failed (${response.status})`);
    }
    const payload = await response.json();
    if (!Array.isArray(payload.repositories)) {
      throw new Error("GitHub installation repository response has no repositories array");
    }
    repositories.push(...payload.repositories.map((repository) => repository.full_name));
    const link = response.headers.get("link") ?? "";
    url = link.match(/<([^>]+)>;\s*rel="next"/)?.[1] ?? "";
  }

  return repositories;
}

function summaryMarkdown(result) {
  return [
    "## GitHub App installation scope",
    "",
    `Compared App installation access with \`docs/repository-dependency-graph.json\`: **${result.matches ? "PASS" : "FAIL"}**.`,
    "",
    `- Expected (${result.expected.length}): ${result.expected.join(", ")}`,
    `- Actual (${result.actual.length}): ${result.actual.join(", ")}`,
    ...(result.missing.length ? [`- Missing: ${result.missing.join(", ")}`] : []),
    ...(result.unexpected.length ? [`- Unexpected: ${result.unexpected.join(", ")}`] : []),
    "",
    "The temporary installation token is read-only (`contents: read`) and is not written to the summary.",
  ].join("\n");
}

async function main() {
  const token = process.env.RELGEO_APP_INSTALLATION_TOKEN;
  const graph = JSON.parse(await fs.readFile(path.join(root, "docs/repository-dependency-graph.json"), "utf8"));
  const expected = graph.nodes.map((node) => node.repository).filter(Boolean);
  const actual = await listInstallationRepositories(fetch, token);
  const result = compareRepositoryScope(expected, actual);
  const summary = summaryMarkdown(result);
  const summaryPath = process.env.GITHUB_STEP_SUMMARY;
  if (summaryPath) await fs.appendFile(summaryPath, `${summary}\n`, "utf8");
  console.log(summary);
  if (!result.matches) throw new Error("GitHub App installation repository scope differs from the dependency graph");
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
