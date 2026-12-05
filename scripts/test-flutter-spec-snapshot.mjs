import { promises as fs } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync, spawnSync } from "node:child_process";
import { buildManifest, checkSnapshot, collectMarkdownFiles } from "./sync-flutter-spec-snapshot.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const sourceRoot = join(root, "spec", "id");
const snapshotRoot = join(root, "flutter", "assets", "relgeo_spec", "v0.5");
const snapshotManifest = JSON.parse(await fs.readFile(join(snapshotRoot, "manifest.json"), "utf8"));
const sourceRevision = execFileSync("git", ["-C", join(root, "spec"), "rev-parse", "HEAD"], { encoding: "utf8" }).trim();
if (snapshotManifest.revision !== sourceRevision) {
  throw new Error(`snapshot manifest revision ${snapshotManifest.revision} does not match checked-out spec revision ${sourceRevision}`);
}
const temporaryRoot = await fs.mkdtemp(join(tmpdir(), "relgeo-spec-snapshot-"));
const temporarySource = join(temporaryRoot, "source");
const temporarySnapshot = join(temporaryRoot, "snapshot");

try {
  await fs.cp(sourceRoot, temporarySource, { recursive: true });
  await fs.cp(snapshotRoot, temporarySnapshot, { recursive: true });

  async function expectErrors(label, mutate, expected) {
    await fs.rm(temporarySnapshot, { recursive: true, force: true });
    await fs.rm(temporarySource, { recursive: true, force: true });
    await fs.cp(snapshotRoot, temporarySnapshot, { recursive: true });
    await fs.cp(sourceRoot, temporarySource, { recursive: true });
    await mutate();
    const errors = await checkSnapshot({ sourceRoot: temporarySource, snapshotRoot: temporarySnapshot, specVersion: "0.5", sourceRevision });
    if (!errors.some((error) => error.includes(expected))) {
      throw new Error(`${label} was not detected: ${errors.join("; ")}`);
    }
  }

  const cleanErrors = await checkSnapshot({ sourceRoot: temporarySource, snapshotRoot: temporarySnapshot, specVersion: "0.5", sourceRevision });
  if (cleanErrors.length !== 0) throw new Error(`clean snapshot failed: ${cleanErrors.join("; ")}`);

  const fixtureRepository = join(temporaryRoot, "revision-fixture");
  const fixtureSource = join(fixtureRepository, "spec", "id");
  const fixtureSnapshot = join(temporaryRoot, "revision-fixture-snapshot");
  const fixtureMarkdown = Buffer.from("# Fixture specification\n");
  await fs.mkdir(fixtureSource, { recursive: true });
  await fs.mkdir(fixtureSnapshot, { recursive: true });
  await fs.writeFile(join(fixtureSource, "README.md"), fixtureMarkdown);
  execFileSync("git", ["init", "-q", fixtureRepository]);
  execFileSync("git", ["-C", fixtureRepository, "config", "user.name", "RelGeo Snapshot Test"]);
  execFileSync("git", ["-C", fixtureRepository, "config", "user.email", "snapshot-test@example.invalid"]);
  execFileSync("git", ["-C", fixtureRepository, "add", "."]);
  execFileSync("git", ["-C", fixtureRepository, "commit", "-q", "-m", "fixture source"]);

  const fixtureFiles = await collectMarkdownFiles(fixtureSource);
  const fixtureManifestPath = join(fixtureSnapshot, "manifest.json");
  const writeFixtureManifest = async () => {
    const revision = execFileSync("git", ["-C", fixtureRepository, "rev-parse", "HEAD"], { encoding: "utf8" }).trim();
    const manifest = buildManifest({ files: fixtureFiles, specVersion: "0.5", sourceRevision: revision });
    await fs.copyFile(join(fixtureSource, "README.md"), join(fixtureSnapshot, "README.md"));
    await fs.writeFile(fixtureManifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
    return revision;
  };
  const runFixtureCheck = () => spawnSync(process.execPath, [
    join(root, "scripts", "sync-flutter-spec-snapshot.mjs"),
    "--check",
    `--source-root=${fixtureSource}`,
    `--snapshot-root=${fixtureSnapshot}`,
    "--spec-version=0.5",
  ], { cwd: root, encoding: "utf8" });

  await writeFixtureManifest();
  const initialRevisionCheck = runFixtureCheck();
  if (initialRevisionCheck.status !== 0) throw new Error(`snapshot revision fixture failed before source revision change: ${initialRevisionCheck.stderr}`);
  await fs.writeFile(join(fixtureRepository, "workflow-metadata.txt"), "revision advanced without spec content change\n");
  execFileSync("git", ["-C", fixtureRepository, "add", "."]);
  execFileSync("git", ["-C", fixtureRepository, "commit", "-q", "-m", "advance source repository revision"]);
  const staleRevisionCheck = runFixtureCheck();
  if (staleRevisionCheck.status === 0 || !staleRevisionCheck.stderr.includes("manifest metadata or digest differs from spec/id")) {
    throw new Error(`stale snapshot revision was not rejected: ${staleRevisionCheck.stdout}${staleRevisionCheck.stderr}`);
  }
  await writeFixtureManifest();
  const refreshedRevisionCheck = runFixtureCheck();
  if (refreshedRevisionCheck.status !== 0) throw new Error(`refreshed snapshot revision did not pass: ${refreshedRevisionCheck.stderr}`);

  await expectErrors("missing file", async () => {
    await fs.rm(join(temporarySnapshot, "README.md"));
  }, "missing snapshot file: README.md");
  await expectErrors("extra file", async () => {
    await fs.writeFile(join(temporarySnapshot, "extra.md"), "unexpected\n");
  }, "extra snapshot file: extra.md");
  await expectErrors("source change", async () => {
    await fs.appendFile(join(temporarySource, "README.md"), "\nchanged without sync\n");
  }, "manifest metadata or digest differs from spec/id");

  console.log("Flutter spec snapshot drift checks passed (clean, missing, extra, source-change, current-revision, stale-revision).");
} finally {
  await fs.rm(temporaryRoot, { recursive: true, force: true });
}
