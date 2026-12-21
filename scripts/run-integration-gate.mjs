#!/usr/bin/env node

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import process from "node:process";
import { execFileSync, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import {
  classifyFailure,
  createEvidenceEnvelope,
  runWithBoundedAttemptsSync,
} from "./orchestration-contract.mjs";
import { inspectPublicEntries } from "./public-boundary.mjs";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(scriptDir, "..");
const localMode = process.argv.includes("--local");
const publicMode = process.argv.includes("--public");
const minimumNodeMajor = 24;
const reportArgument = process.argv.find((argument) => argument.startsWith("--report="));
const reportPath = reportArgument
  ? path.resolve(root, reportArgument.slice("--report=".length))
  : null;

if (localMode === publicMode) {
  console.error("Usage: node scripts/run-integration-gate.mjs --local|--public [--report=PATH]");
  console.error("Choose exactly one mode.");
  process.exit(2);
}

const results = [];
const temporaryRoots = [];
const baselineManifest = JSON.parse(
  fs.readFileSync(path.join(root, "docs", "integration-baseline.json"), "utf8"),
);
const baselinePackageVersions = new Map(
  baselineManifest.submodules
    .filter(
      (entry) =>
        entry.package?.name?.startsWith("@relgeo/") && entry.package?.version,
    )
    .map((entry) => [entry.package.name, entry.package.version]),
);

function workspaceRevision() {
  return execFileSync("git", ["rev-parse", "HEAD"], {
    cwd: root,
    encoding: "utf8",
  }).trim();
}

function packageManagerVersion() {
  const result = spawnSync("pnpm", ["--version"], {
    cwd: root,
    encoding: "utf8",
  });
  return result.status === 0 ? result.stdout.trim() : null;
}

const observedPnpmVersion = packageManagerVersion();

function stageEnvironment(cwd) {
  return {
    mode: localMode ? "local-workspace" : "public-registry",
    boundary: localMode ? (cwd === root ? "workspace" : "temporary-checkout") : (cwd === root ? "remote-provider" : "temporary-checkout"),
    node: process.version,
    pnpm: observedPnpmVersion,
  };
}

function evidenceEnvelope() {
  return createEvidenceEnvelope({
    evidenceClass: localMode ? "local-workspace" : "public-registry",
    evidenceState: "current",
    workspaceRevision: workspaceRevision(),
    baselineName: baselineManifest.baselineName,
    baselineCapturedAt: baselineManifest.capturedAt ?? null,
    compatibilityLine: baselineManifest.compatibilityLine,
    childRevisions: Object.fromEntries(
      (baselineManifest.submodules ?? []).map((entry) => [entry.path, entry.revision]),
    ),
    toolchain: {
      node: process.version,
      pnpm: observedPnpmVersion,
    },
    command: `node scripts/run-integration-gate.mjs ${localMode ? "--local" : "--public"}`,
    limitations: [],
  });
}

function writeReport(report) {
  if (!reportPath) return;
  fs.mkdirSync(path.dirname(reportPath), { recursive: true });
  fs.writeFileSync(reportPath, JSON.stringify(report, null, 2) + "\n");
  console.log("\nReport written; local report path is omitted from evidence.");
}

function stageFailureMetadata({ passed, error = "", output = "" }) {
  if (passed) {
    return {
      blockerClass: null,
      remediation: null,
      decisionRequired: false,
      decisionNeeded: false,
      dependencyImpact: "none",
      downstreamImpact: "none",
      dependencyStatus: "ready",
    };
  }
  const failure = classifyFailure({ error, output });
  return {
    ...failure,
    dependencyImpact: "Dependent stages remain untrusted until this stage passes or is explicitly classified as unavailable.",
    downstreamImpact: "Dependent stages remain untrusted until this stage passes or is explicitly classified as unavailable.",
    dependencyStatus: "blocked",
  };
}

function reportAttempt(attemptResult) {
  return {
    attempt: attemptResult.attempt,
    attemptId: attemptResult.attemptId ?? "attempt-" + attemptResult.attempt,
    previousAttemptId: attemptResult.previousAttemptId ?? null,
    passed: attemptResult.passed,
    exitCode: attemptResult.exitCode ?? 1,
    durationMs: attemptResult.durationMs ?? null,
    blockerClass: attemptResult.blockerClass ?? null,
    retryable: attemptResult.retryable ?? false,
    remediation: attemptResult.remediation ?? null,
    decisionRequired: attemptResult.decisionRequired ?? false,
    decisionNeeded: attemptResult.decisionNeeded ?? attemptResult.decisionRequired ?? false,
  };
}

function singleAttemptEvidence({ passed, exitCode, failure = null, owner, repository, surface }) {
  const attempt = {
    attempt: 1,
    attemptId: "attempt-1",
    previousAttemptId: null,
    passed,
    exitCode,
    blockerClass: failure?.blockerClass ?? null,
    retryable: failure?.retryable ?? false,
    remediation: failure?.remediation ?? null,
    decisionRequired: failure?.decisionRequired ?? false,
    decisionNeeded: failure?.decisionNeeded ?? failure?.decisionRequired ?? false,
  };
  return {
    retryPolicy: { maxAttempts: 1, backoffMs: 0, attemptsUsed: 1, exhausted: !passed },
    attempts: [attempt],
    attemptLinks: [{
      attemptId: "attempt-1",
      attempt: 1,
      previousAttemptId: null,
      linkedToFirstFailure: passed ? null : "attempt-1",
    }],
    firstFailure: passed
      ? null
      : {
        ...attempt,
        owner,
        repository,
        surface,
      },
  };
}

const nodeMajor = Number(process.versions.node.split(".")[0]);
if (nodeMajor < minimumNodeMajor) {
  const message = "RelGeo integration gate requires Node.js " + minimumNodeMajor + "+; found " + process.versions.node + ".";
  const blocker = classifyFailure({ prerequisite: true, error: message });
  const report = {
    schemaVersion: 1,
    contract: "integration-gate-v1",
    mode: localMode ? "local-workspace" : "public-registry",
    generatedAt: new Date().toISOString(),
    passed: false,
    evidence: {
      ...evidenceEnvelope(),
      limitations: ["declared Node.js minimum is 24"],
    },
    blocker: {
      ...blocker,
      owner: "relgeo/workspace",
      repository: "relgeo/workspace",
      surface: "integration-gate",
      command: `node scripts/run-integration-gate.mjs ${localMode ? "--local" : "--public"}`,
      dependencyImpact: "All integration stages remain blocked until the declared Node.js runtime is available.",
      dependencyStatus: "blocked",
    },
    summary: { total: 1, passed: 0, failed: 1, blocked: 1 },
    results: [{
      label: "toolchain: Node.js prerequisite",
      command: "node",
      args: [],
      passed: false,
      exitCode: 2,
      owner: "relgeo/workspace",
      repository: "relgeo/workspace",
      surface: "toolchain",
      blockerClass: blocker.blockerClass,
      remediation: blocker.remediation,
      decisionRequired: blocker.decisionRequired,
      decisionNeeded: blocker.decisionNeeded,
      dependencyImpact: "All integration stages remain blocked until the declared Node.js runtime is available.",
      downstreamImpact: "All integration stages remain blocked until the declared Node.js runtime is available.",
      dependencyStatus: "blocked",
      ...singleAttemptEvidence({
        passed: false,
        exitCode: 2,
        failure: blocker,
        owner: "relgeo/workspace",
        repository: "relgeo/workspace",
        surface: "toolchain",
      }),
      environment: stageEnvironment(root),
      artifact: null,
      limitation: "declared Node.js minimum is 24",
      error: message,
    }],
  };
  writeReport(report);
  console.error(message);
  process.exit(2);
}

function runStage(label, command, args, cwd = root, environment = process.env) {
  const startedAt = Date.now();
  console.log("\n==> " + label);
  console.log("$ " + [command, ...args].join(" "));
  const execution = runWithBoundedAttemptsSync((attempt) => {
    const result = spawnSync(command, args, {
      cwd,
      env: environment,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    });
    if (result.stdout) process.stdout.write(result.stdout);
    if (result.stderr) process.stderr.write(result.stderr);
    return {
      passed: result.status === 0,
      exitCode: result.status ?? 1,
      error: result.error?.message,
      output: (result.stdout ?? "") + "\n" + (result.stderr ?? ""),
      durationMs: Date.now() - startedAt,
      attempt,
    };
  });
  const finalAttempt = execution.finalAttempt;
  const passed = execution.passed;
  const failure = passed ? null : finalAttempt;
  const entry = {
    label,
    command,
    args,
    passed,
    exitCode: finalAttempt.exitCode ?? 1,
    durationMs: Date.now() - startedAt,
    owner: "relgeo/workspace",
    repository: "relgeo/workspace",
    surface: label.split(":")[0],
    blockerClass: failure?.blockerClass ?? null,
    remediation: failure?.remediation ?? null,
    decisionRequired: failure?.decisionRequired ?? false,
    dependencyImpact: failure
      ? "Dependent stages remain untrusted until this stage passes or is explicitly classified as unavailable."
      : "none",
    downstreamImpact: failure
      ? "Dependent stages remain untrusted until this stage passes or is explicitly classified as unavailable."
      : "none",
    dependencyStatus: failure ? "blocked" : "ready",
    retryPolicy: execution.retryPolicy,
    environment: stageEnvironment(cwd),
    artifact: null,
    limitation: failure?.remediation ?? null,
    attempts: execution.attempts.map(reportAttempt),
    attemptLinks: execution.attemptLinks,
    firstFailure: execution.firstFailure
      ? {
        ...reportAttempt(execution.firstFailure),
        owner: "relgeo/workspace",
        repository: "relgeo/workspace",
        surface: label.split(":")[0],
        dependencyImpact: "Dependent stages remain untrusted until this stage passes or is explicitly classified as unavailable.",
        downstreamImpact: "Dependent stages remain untrusted until this stage passes or is explicitly classified as unavailable.",
        dependencyStatus: "blocked",
      }
      : null,
  };
  if (finalAttempt.error) entry.error = finalAttempt.error;
  results.push(entry);
  console.log((passed ? "[PASS] " : "[FAIL] ") + label + " (" + entry.durationMs + " ms)");
  return passed;
}

function runWorkspacePackageStage(packageName, scriptName) {
  const environment = packageName === "relgeo-docs-site"
    ? {
      ...process.env,
      RELGEO_DOCS_SITE_URL: "https://relgeo.github.io",
      RELGEO_DOCS_BASE: "/",
      RELGEO_DOCS_REQUIRE_PUBLIC_URL: "1",
    }
    : packageName === "relgeo-playground" && scriptName === "test"
      ? { ...process.env, RELGEO_WORKSPACE_FIXTURES: "1" }
      : process.env;
  return runStage(
    packageName + ": " + scriptName,
    "pnpm",
    ["--filter", packageName, "run", scriptName],
    root,
    environment,
  );
}

function ensurePlaywrightChromium(label, cwd, environment = process.env) {
  if (environment.PLAYWRIGHT_EXECUTABLE_PATH) {
    console.log(
      `[INFO] ${label}: using PLAYWRIGHT_EXECUTABLE_PATH; skipping browser download`,
    );
    return true;
  }

  const playwrightInstallArgs = ["exec", "playwright", "install"];
  if (process.env.CI) playwrightInstallArgs.push("--with-deps");
  playwrightInstallArgs.push("chromium");
  return runStage(label, "pnpm", playwrightInstallArgs, cwd, environment);
}

function runPackBoundaryStage(packageName, cwd) {
  const label = packageName + ": npm pack boundary";
  const startedAt = Date.now();
  const result = spawnSync("npm", ["pack", "--dry-run", "--json"], {
    cwd,
    env: process.env,
    encoding: "utf8",
  });
  let passed = result.status === 0;
  let error = result.error?.message;
  if (passed) {
    try {
      const packReport = JSON.parse(result.stdout);
      const files = packReport.flatMap((entry) => entry.files ?? []);
      const boundary = inspectPublicEntries(files.map((entry) => ({ path: entry.path })));
      const invalidFiles = boundary.violations.map((entry) => entry.path);
      if (invalidFiles.length > 0) {
        passed = false;
        error = "forbidden pack entries detected";
      }
    } catch (parseError) {
      passed = false;
      error = "could not parse npm pack JSON: " + parseError.message;
    }
  }
  const entry = {
    label,
    command: "npm",
    args: ["pack", "--dry-run", "--json"],
    passed,
    exitCode: result.status ?? 1,
    durationMs: Date.now() - startedAt,
    owner: "relgeo/workspace",
    repository: "relgeo/workspace",
    surface: label.split(":")[0],
    ...stageFailureMetadata({
      passed,
      error,
      output: (result.stderr ?? "") + "\n" + (result.stdout ?? ""),
    }),
    ...singleAttemptEvidence({
      passed,
      exitCode: result.status ?? 1,
      failure: passed ? null : classifyFailure({
        error,
        output: (result.stderr ?? "") + "\n" + (result.stdout ?? ""),
      }),
      owner: "relgeo/workspace",
      repository: "relgeo/workspace",
      surface: label.split(":")[0],
    }),
    ...(error ? { error } : {}),
    environment: stageEnvironment(cwd),
    artifact: {
      kind: "npm-pack-dry-run",
      identity: packageName,
    },
    limitation: error ?? null,
  };
  results.push(entry);
  console.log((passed ? "[PASS] " : "[FAIL] ") + label + " (" + entry.durationMs + " ms)");
  return passed;
}

const publicRegistryProbe = [
  "const https = require('node:https');",
  "const request = https.get('https://registry.npmjs.org/', { headers: { accept: 'application/json' } }, (response) => {",
  "  response.resume();",
  "  response.on('end', () => {",
  "    if (response.statusCode >= 200 && response.statusCode < 300) process.exit(0);",
  "    console.error('registry HTTP ' + response.statusCode);",
  "    process.exit(1);",
  "  });",
  "});",
  "request.setTimeout(10000, () => { console.error('registry request timed out'); request.destroy(); process.exit(1); });",
  "request.on('error', (error) => { console.error(error.code || error.message); process.exit(1); });",
].join("\n");

function copyPlaygroundArtifact(label, source, destination) {
  const startedAt = Date.now();
  let passed = true;
  let error;
  try {
    if (!source || !fs.existsSync(path.join(source, "index.html"))) {
      throw new Error("missing artifact: Playground dist/index.html");
    }
    if (!fs.existsSync(path.join(source, "playground-provenance.json"))) {
      throw new Error("missing provenance: Playground dist/playground-provenance.json");
    }
    fs.rmSync(destination, { recursive: true, force: true });
    fs.mkdirSync(path.dirname(destination), { recursive: true });
    fs.cpSync(source, destination, { recursive: true });
  } catch (copyError) {
    passed = false;
    error = copyError.message || "artifact copy failed";
  }
  const failure = passed ? null : classifyFailure({ error });
  results.push({
    label,
    command: "copy-built-artifact",
    args: [],
    passed,
    exitCode: passed ? 0 : 1,
    durationMs: Date.now() - startedAt,
    owner: "relgeo/workspace",
    repository: "relgeo/workspace",
    surface: label.split(":")[0],
    ...stageFailureMetadata({ passed, error }),
    ...singleAttemptEvidence({
      passed,
      exitCode: passed ? 0 : 1,
      failure,
      owner: "relgeo/workspace",
      repository: "relgeo/workspace",
      surface: label.split(":")[0],
    }),
    ...(error ? { error } : {}),
    environment: stageEnvironment(root),
    artifact: {
      kind: "assembled-playground-artifact",
      identity: "relgeo.github.io/dist/playground",
    },
    limitation: error ?? null,
  });
  console.log((passed ? "[PASS] " : "[FAIL] ") + label);
  return passed;
}

function copyForPublicGate(repositoryPath) {
  const source = path.join(root, repositoryPath);
  const temporaryRoot = fs.mkdtempSync(path.join(os.tmpdir(), "relgeo-integration-"));
  const target = path.join(temporaryRoot, path.basename(repositoryPath));
  const excluded = new Set([
    ".git",
    "node_modules",
    "dist",
    "dist-ssr",
    "build",
    ".astro",
    ".vite",
    "coverage",
    ".local",
  ]);
  fs.cpSync(source, target, {
    recursive: true,
    filter(sourcePath) {
      const relative = path.relative(source, sourcePath);
      const firstSegment = relative.split(path.sep)[0];
      return !excluded.has(firstSegment);
    },
  });

  const gitProbe = spawnSync("git", ["-C", temporaryRoot, "rev-parse", "--is-inside-work-tree"], {
    encoding: "utf8",
  });
  if (gitProbe.status === 0) {
    throw new Error("public temporary checkout unexpectedly contains Git metadata");
  }

  // Some package tests intentionally consume shared, checked-in contract
  // inputs outside the package directory. A public-boundary checkout must
  // assemble those inputs explicitly; otherwise a missing sibling is
  // misclassified as an environment failure even though the published
  // package and its runtime dependencies are valid.
  const sharedPaths = new Set(["fixtures"]);
  if (repositoryPath === "core") sharedPaths.add("spec");
  if (repositoryPath === "remark-relgeo") sharedPaths.add("renderer-svg");

  for (const sharedPath of sharedPaths) {
    const sharedSource = path.join(root, sharedPath);
    if (!fs.existsSync(sharedSource)) continue;
    fs.cpSync(sharedSource, path.join(temporaryRoot, sharedPath), {
      recursive: true,
      filter(sourcePath) {
        return path.basename(sourcePath) !== ".git"
          && path.basename(sourcePath) !== "node_modules"
          && path.basename(sourcePath) !== "dist";
      },
    });
  }
  temporaryRoots.push(temporaryRoot);
  return target;
}

function verifyTemporaryCheckoutBoundary() {
  const temporaryRoot = fs.mkdtempSync(path.join(os.tmpdir(), "relgeo-public-boundary-probe-"));
  const startedAt = Date.now();
  const probe = spawnSync("git", ["-C", temporaryRoot, "rev-parse", "--is-inside-work-tree"], {
    encoding: "utf8",
  });
  const passed = probe.status !== 0;
  const error = passed ? null : "temporary public checkout unexpectedly resolves as a Git worktree";
  results.push({
    label: "public-boundary: non-git temporary checkout",
    command: "git",
    args: ["-C", "<temporary-root>", "rev-parse", "--is-inside-work-tree"],
    passed,
    exitCode: probe.status ?? 1,
    durationMs: Date.now() - startedAt,
    owner: "relgeo/workspace",
    repository: "relgeo/workspace",
    surface: "public-boundary",
    ...stageFailureMetadata({ passed, error, output: probe.stderr ?? "" }),
    ...singleAttemptEvidence({
      passed,
      exitCode: probe.status ?? 1,
      failure: passed ? null : classifyFailure({ error }),
      owner: "relgeo/workspace",
      repository: "relgeo/workspace",
      surface: "public-boundary",
    }),
    environment: stageEnvironment(temporaryRoot),
    artifact: null,
    limitation: passed ? "Git metadata is intentionally absent; revisions are supplied through explicit provenance inputs." : error,
    ...(error ? { error } : {}),
  });
  fs.rmSync(temporaryRoot, { recursive: true, force: true });
  console.log((passed ? "[PASS] " : "[FAIL] ") + "public-boundary: non-git temporary checkout");
  return passed;
}

function pinPublicRegistryVersions(cwd) {
  const packagePath = path.join(cwd, "package.json");
  if (!fs.existsSync(packagePath) || baselinePackageVersions.size === 0) return () => {};

  const original = fs.readFileSync(packagePath, "utf8");
  const packageJson = JSON.parse(original);
  const pnpm = packageJson.pnpm && typeof packageJson.pnpm === "object" ? packageJson.pnpm : {};
  const overrides = pnpm.overrides && typeof pnpm.overrides === "object" ? pnpm.overrides : {};
  packageJson.pnpm = {
    ...pnpm,
    overrides: {
      ...overrides,
      ...Object.fromEntries(baselinePackageVersions),
    },
  };
  fs.writeFileSync(packagePath, JSON.stringify(packageJson, null, 2) + "\n");

  return () => fs.writeFileSync(packagePath, original);
}

function runPublicPackage(packageName, repositoryPath, scripts) {
  const cwd = copyForPublicGate(repositoryPath);
  const restorePackageJson = pinPublicRegistryVersions(cwd);
  try {
    const installed = runStage(
      packageName + ": public registry install",
      "pnpm",
      ["install", "--no-frozen-lockfile", "--lockfile=false", "--registry=https://registry.npmjs.org/"],
      cwd,
    );
    if (!installed) return false;

    let passed = true;
    for (const scriptName of scripts) {
      passed = runStage(packageName + ": " + scriptName + " (public registry)", "pnpm", ["run", scriptName], cwd) && passed;
    }
    passed = runPackBoundaryStage(packageName, cwd) && passed;
    return passed;
  } finally {
    restorePackageJson();
  }
}

function runPublicConsumer(packageName, repositoryPath, scripts, options = {}) {
  const cwd = copyForPublicGate(repositoryPath);
  const restorePackageJson = pinPublicRegistryVersions(cwd);
  let environment = process.env;
  if (repositoryPath === "relgeo.github.io") {
    const websiteRevision = execFileSync("git", ["-C", path.join(root, repositoryPath), "rev-parse", "HEAD"], {
      encoding: "utf8",
    }).trim();
    const playgroundRevision = execFileSync("git", ["-C", path.join(root, "playground"), "rev-parse", "HEAD"], {
      encoding: "utf8",
    }).trim();
    const specRevision = execFileSync("git", ["-C", path.join(root, "spec"), "rev-parse", "HEAD"], {
      encoding: "utf8",
    }).trim();
    const specTarget = path.join(cwd, ".ci", "spec");
    fs.mkdirSync(path.dirname(specTarget), { recursive: true });
    fs.cpSync(path.join(root, "spec"), specTarget, {
      recursive: true,
      filter: (sourcePath) => path.basename(sourcePath) !== ".git",
    });
    const compatibilityTarget = path.join(path.dirname(cwd), "docs", "compatibility-matrix.json");
    fs.mkdirSync(path.dirname(compatibilityTarget), { recursive: true });
    fs.copyFileSync(path.join(root, "docs", "compatibility-matrix.json"), compatibilityTarget);
    environment = {
      ...process.env,
      RELGEO_SPEC_PATH: path.join(specTarget, "id"), RELGEO_INTEGRATION_BASELINE: path.join(root, "docs", "integration-baseline.json"),
      RELGEO_SPEC_ROOT: path.join(root, "spec"),
      RELGEO_PLAYGROUND_ROOT: path.join(root, "playground"),
      RELGEO_WEBSITE_REVISION: websiteRevision,
      RELGEO_PLAYGROUND_REVISION: playgroundRevision,
      RELGEO_SPEC_REVISION: specRevision,
      RELGEO_COMPATIBILITY_MATRIX: compatibilityTarget,
      RELGEO_DOCS_SITE_URL: "https://relgeo.github.io",
      RELGEO_DOCS_BASE: "/",
      RELGEO_DOCS_REQUIRE_PUBLIC_URL: "1",
    };
  }
  try {
    const installed = runStage(
      packageName + ": public registry install",
      "pnpm",
      ["install", "--no-frozen-lockfile", "--lockfile=false", "--registry=https://registry.npmjs.org/"],
      cwd,
      environment,
    );
    if (!installed) return false;

    let passed = true;
    if (repositoryPath === "playground") {
      environment = {
        ...process.env,
        RELGEO_PLAYGROUND_REVISION: execFileSync("git", ["-C", path.join(root, repositoryPath), "rev-parse", "HEAD"], {
          encoding: "utf8",
        }).trim(),
      };
      passed = ensurePlaywrightChromium(
        packageName + ": Playwright Chromium (public registry)",
        cwd,
        environment,
      ) && passed;
    }

    for (const scriptName of scripts) {
      passed = runStage(packageName + ": " + scriptName + " (public registry)", "pnpm", ["run", scriptName], cwd, environment) && passed;
      if (scriptName === "build" && options.playgroundDist) {
        passed = copyPlaygroundArtifact(
          packageName + ": assemble public Playground artifact",
          options.playgroundDist,
          path.join(cwd, "dist", "playground"),
        ) && passed;
      } else if (scriptName === "build" && repositoryPath === "relgeo.github.io") {
        passed = copyPlaygroundArtifact(
          packageName + ": assemble public Playground artifact",
          null,
          path.join(cwd, "dist", "playground"),
        ) && passed;
      }
    }
    return { cwd, installed: true, passed };
  } finally {
    restorePackageJson();
  }
}

function cleanupTemporaryRoots() {
  for (const temporaryRoot of temporaryRoots) {
    fs.rmSync(temporaryRoot, { recursive: true, force: true });
  }
}

runStage("baseline: strict verification", process.execPath, [
  "scripts/verify-baseline.mjs",
  "--strict",
]);
runStage("baseline: failure injection", process.execPath, [
  "scripts/test-baseline-failure.mjs",
]);

if (localMode) {
  // The stage captures output and has no interactive terminal for pnpm prompts.
  runStage("workspace: frozen install", "pnpm", ["install", "--frozen-lockfile"], root, {
    ...process.env,
    CI: "true",
  });

  ensurePlaywrightChromium(
    "workspace: Playwright Chromium",
    path.join(root, "playground"),
    process.env,
  );

  const packageStages = [
    ["@relgeo/geometry", ["lint", "build", "test"]],
    ["@relgeo/core", ["lint", "build", "test"]],
    ["@relgeo/renderer-svg", ["lint", "build", "test", "test:dist"]],
    ["@relgeo/language-service", ["lint", "build", "test"]],
    ["@relgeo/remark-relgeo-hl", ["lint", "build", "test"]],
    ["@relgeo/remark-relgeo", ["lint", "build", "test"]],
    ["@relgeo/cli", ["build", "test"]],
  ];

  for (const [packageName, scripts] of packageStages) {
    for (const scriptName of scripts) {
      runWorkspacePackageStage(packageName, scriptName);
    }
  }

  const consumerStages = [
    ["relgeo-playground", "lint"],
    ["relgeo-playground", "test"],
    ["relgeo-playground", "audit:ux"],
    ["relgeo-playground", "build"],
    ["relgeo-playground", "test:e2e"],
    ["relgeo-docs-site", "check"],
    ["relgeo-docs-site", "build"],
    ["relgeo-docs-site", "test"],
    ["relgeo-docs-site", "provenance:check"],
    ["relgeo-docs-site", "provenance:pages"],
    ["relgeo-docs-site", "test:pages-artifact"],
  ];

  for (const [packageName, scriptName] of consumerStages) {
    if (packageName === "relgeo-docs-site" && scriptName === "test:pages-artifact") {
      copyPlaygroundArtifact(
        "relgeo-docs-site: assemble workspace Playground artifact",
        path.join(root, "playground", "dist"),
        path.join(root, "relgeo.github.io", "dist", "playground"),
      );
    }
    runWorkspacePackageStage(packageName, scriptName);
  }

  runStage("workspace: expression contract", process.execPath, [
    "scripts/run-expression-conformance.mjs",
  ]);
  runStage("workspace: normalized arithmetic", process.execPath, [
    "scripts/run-normalized-arithmetic.mjs",
  ]);
  runStage("workspace: normalized resolver", process.execPath, [
    "scripts/run-normalized-resolver.mjs",
  ]);
  runStage("workspace: path join and point attributes", process.execPath, [
    "scripts/run-path-join-point.mjs",
  ]);
  runStage("workspace: normalized arithmetic consumers", process.execPath, [
    "scripts/check-normalized-arithmetic-consumers.mjs",
  ]);
  runStage("workspace: shared conformance fixtures", process.execPath, [
    "scripts/run-conformance-fixtures.mjs",
  ]);
  runStage("workspace: Boolean operation matrix", process.execPath, [
    "scripts/run-boolean-matrix.mjs",
  ]);
  runStage("workspace: Boolean process determinism", process.execPath, [
    "scripts/stress-boolean.mjs",
  ]);
} else if (runStage(
  "public-registry: reachability preflight",
  process.execPath,
  ["-e", publicRegistryProbe],
  root,
) && verifyTemporaryCheckoutBoundary()) {
  try {
    const packageStages = [
      ["@relgeo/geometry", "geometry", ["lint", "build", "test"]],
      ["@relgeo/core", "core", ["lint", "build", "test"]],
      ["@relgeo/renderer-svg", "renderer-svg", ["lint", "build", "test", "test:dist"]],
      ["@relgeo/language-service", "language-service", ["lint", "build", "test"]],
      ["@relgeo/remark-relgeo-hl", "remark-relgeo-hl", ["lint", "build", "test"]],
      ["@relgeo/remark-relgeo", "remark-relgeo", ["lint", "build", "test"]],
      ["@relgeo/cli", "cli", ["build", "test"]],
    ];

    for (const [packageName, repositoryPath, scripts] of packageStages) {
      runPublicPackage(packageName, repositoryPath, scripts);
    }

    const publicPlayground = runPublicConsumer("relgeo-playground", "playground", [
      "lint",
      "test",
      "audit:ux",
      "build",
      "test:e2e",
    ]);
    runPublicConsumer("relgeo-docs-site", "relgeo.github.io", [
      "check",
      "build",
      "test",
      "provenance:pages",
      "test:pages-artifact",
    ], {
      playgroundDist: publicPlayground?.cwd
        ? path.join(publicPlayground.cwd, "dist")
        : null,
    });
  } finally {
    cleanupTemporaryRoots();
  }
}

const failed = results.filter((result) => !result.passed);
const report = {
  schemaVersion: 1,
  contract: "integration-gate-v1",
  mode: localMode ? "local-workspace" : "public-registry",
  generatedAt: new Date().toISOString(),
  passed: failed.length === 0,
  evidence: evidenceEnvelope(),
  baseline: {
    workspaceRevision: workspaceRevision(),
    name: baselineManifest.baselineName,
    compatibilityLine: baselineManifest.compatibilityLine,
    submodules: baselineManifest.submodules.map((entry) => ({
      path: entry.path,
      revision: entry.revision,
      package: entry.package ?? null,
    })),
  },
  summary: {
    total: results.length,
    passed: results.length - failed.length,
    failed: failed.length,
    blocked: results.filter((result) => result.blockerClass && result.blockerClass !== "target-defect").length,
  },
  results,
};

writeReport(report);

console.log(
  "\nIntegration gate summary: " +
    report.summary.passed +
    " passed, " +
    report.summary.failed +
    " failed, " +
    report.summary.total +
    " total",
);

process.exitCode = failed.length ? 1 : 0;
