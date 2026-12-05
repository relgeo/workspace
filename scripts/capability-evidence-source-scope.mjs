import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";

const acceptedGraphPaths = new Set([
  "playground",
  "relgeo.github.io",
  "spec",
  "docs/integration-baseline.json",
  "docs/compatibility-matrix.json",
]);

export function isAllowedCapabilityProposalSource(changes) {
  if (!Array.isArray(changes) || changes.length === 0) return false;
  return changes.every(({ status, path }) => {
    const ledgerAddition = status === "A"
      && /^docs\/evidence\/ledger\/[^/]+\.json$/.test(path)
      && !/^docs\/evidence\/ledger\/schema-v\d+\.json$/.test(path);
    const acceptedGraphUpdate = status === "M" && acceptedGraphPaths.has(path);
    return ledgerAddition || acceptedGraphUpdate;
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const event = process.env.EVENT_NAME ?? "";
  const before = process.env.BEFORE_REVISION ?? "";
  let eligible = false;
  if (event === "push" && /^[a-f0-9]{40}$/.test(before) && !/^0+$/.test(before)) {
    try {
      const output = execFileSync("git", ["diff", "--name-status", "--no-renames", before, "HEAD"], {
        encoding: "utf8",
        stdio: ["ignore", "pipe", "ignore"],
      });
      const changes = output.trim().split(/\r?\n/).filter(Boolean).map((line) => {
        const [status, ...parts] = line.split("\t");
        return { status, path: parts.join("\t") };
      });
      eligible = isAllowedCapabilityProposalSource(changes);
    } catch {
      eligible = false;
    }
  }
  process.stdout.write(`${eligible}\n`);
}
