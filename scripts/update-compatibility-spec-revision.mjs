import { readFile, writeFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const revisionArgument = process.argv.find((argument) => argument.startsWith("--revision="));
const revision = revisionArgument?.slice("--revision=".length).trim().toLowerCase();

if (!/^[0-9a-f]{40}$/.test(revision ?? "")) {
  throw new Error("Usage: node scripts/update-compatibility-spec-revision.mjs --revision=<full-40-character-spec-sha>");
}

const gitlink = execFileSync("git", ["ls-files", "-s", "--", "spec"], {
  cwd: root,
  encoding: "utf8",
}).trim().match(/^160000 ([0-9a-f]{40}) \d\tspec$/)?.[1];
if (gitlink !== revision) {
  throw new Error(`Refusing compatibility update: staged spec gitlink ${gitlink ?? "<missing>"} does not match ${revision}.`);
}

const matrixPath = resolve(root, "docs/compatibility-matrix.json");
const matrix = JSON.parse(await readFile(matrixPath, "utf8"));
if (matrix.contract?.specPath !== "spec" || typeof matrix.contract.specRevision !== "string") {
  throw new Error("Compatibility matrix does not declare the expected spec contract fields.");
}
matrix.contract.specRevision = revision;
await writeFile(matrixPath, `${JSON.stringify(matrix, null, 2)}\n`);
