# RelGeo Repository Dependency Graph

**Status:** canonical architecture map for repository-level dependencies  
**Reviewed:** 2026-11-30
**Compatibility line:** RelGeo DSL `0.5.x`  
**Scope:** root workspace and its 12 child repositories

This document joins package imports, peer/dev dependencies, normative contracts,
build inputs, cross-language conformance, deployment inputs, and orchestration
into one view. Arrows are typed: a contract or build-input edge does not imply a
runtime import. The machine-readable registry is
[`docs/repository-dependency-graph.json`](./repository-dependency-graph.json);
it supplies typed edges and impact actions. `pnpm run dependency:graph:check`
validates repository registration, package declarations, evidence paths,
explicit cross-repository `actions/checkout` and `actions/download-artifact`
references, plus literal `createDispatchEvent` repository targets and event
types in registered workflows, and the generated complete Mermaid projection
below. This keeps child CI/evidence dispatch routes from drifting away from the
graph. Run
`pnpm run dependency:graph:render` after changing the registry. The later
section-specific diagrams are curated explanatory views; CI does not yet verify
that each one includes every applicable registry edge. Repository references
assembled dynamically or expressed outside those workflow actions still need
explicit source audits.

## Complete typed graph (generated from registry)

<!-- BEGIN GENERATED REPOSITORY DEPENDENCY GRAPH -->
```mermaid
flowchart LR
  repo_workspace["workspace<br/>coordinator"]
  repo_spec["spec<br/>contract"]
  repo_geometry["geometry<br/>package"]
  repo_core["core<br/>package"]
  repo_renderer_svg["renderer-svg<br/>package"]
  repo_language_service["language-service<br/>package"]
  repo_remark_relgeo["remark-relgeo<br/>package"]
  repo_remark_relgeo_hl["remark-relgeo-hl<br/>package"]
  repo_cli["cli<br/>package"]
  repo_playground["playground<br/>application"]
  repo_relgeo_github_io["relgeo.github.io<br/>website"]
  repo_mcp["mcp<br/>dart-package"]
  repo_flutter["flutter<br/>application"]
  repo_geometry -->|npm-runtime| repo_core
  repo_geometry -->|npm-runtime| repo_renderer_svg
  repo_core -->|npm-peer| repo_language_service
  repo_core -->|npm-dev| repo_language_service
  repo_core -->|npm-dev| repo_renderer_svg
  repo_renderer_svg -->|npm-dev| repo_core
  repo_core -->|npm-runtime| repo_cli
  repo_renderer_svg -->|npm-runtime| repo_cli
  repo_core -->|npm-runtime| repo_remark_relgeo
  repo_renderer_svg -->|npm-runtime| repo_remark_relgeo
  repo_language_service -->|npm-peer| repo_remark_relgeo_hl
  repo_language_service -->|npm-dev| repo_remark_relgeo_hl
  repo_core -->|npm-runtime| repo_playground
  repo_language_service -->|npm-runtime| repo_playground
  repo_renderer_svg -->|npm-runtime| repo_playground
  repo_remark_relgeo -->|npm-runtime| repo_relgeo_github_io
  repo_remark_relgeo_hl -->|npm-runtime| repo_relgeo_github_io
  repo_playground -->|pages-artifact| repo_relgeo_github_io
  repo_spec -->|documentation-input| repo_relgeo_github_io
  repo_spec -->|offline-snapshot| repo_flutter
  repo_workspace -->|workflow-tooling| repo_spec
  repo_mcp -->|dart-path| repo_flutter
  repo_workspace -->|shared-fixtures| repo_flutter
  repo_workspace -->|shared-fixtures| repo_core
  repo_workspace -->|shared-fixtures| repo_renderer_svg
  repo_workspace -->|shared-fixtures| repo_language_service
  repo_workspace -->|shared-fixtures| repo_remark_relgeo
  repo_workspace -->|shared-fixtures| repo_remark_relgeo_hl
  repo_workspace -->|shared-fixtures| repo_cli
  repo_workspace -->|shared-fixtures| repo_mcp
  repo_spec -->|normative-contract| repo_core
  repo_spec -->|normative-contract| repo_geometry
  repo_spec -->|normative-contract| repo_language_service
  repo_workspace -->|pnpm-workspace-member| repo_cli
  repo_workspace -->|pnpm-workspace-member| repo_core
  repo_workspace -->|pnpm-workspace-member| repo_geometry
  repo_workspace -->|pnpm-workspace-member| repo_language_service
  repo_workspace -->|pnpm-workspace-member| repo_playground
  repo_workspace -->|pnpm-workspace-member| repo_relgeo_github_io
  repo_workspace -->|pnpm-workspace-member| repo_remark_relgeo
  repo_workspace -->|pnpm-workspace-member| repo_remark_relgeo_hl
  repo_workspace -->|pnpm-workspace-member| repo_renderer_svg
  repo_geometry -->|ci-source-selector| repo_core
  repo_geometry -->|ci-source-selector| repo_renderer_svg
  repo_core -->|ci-source-selector| repo_renderer_svg
  repo_geometry -->|ci-source-selector| repo_language_service
  repo_core -->|ci-source-selector| repo_language_service
  repo_workspace -->|accepted-baseline-selector| repo_language_service
  repo_workspace -->|accepted-baseline-selector| repo_cli
  repo_geometry -->|ci-source-selector| repo_cli
  repo_core -->|ci-source-selector| repo_cli
  repo_renderer_svg -->|ci-source-selector| repo_cli
  repo_workspace -->|accepted-baseline-selector| repo_playground
  repo_workspace -->|accepted-baseline-selector| repo_relgeo_github_io
  repo_relgeo_github_io -->|pages-evidence-artifact| repo_workspace
  repo_spec -->|ci-evidence-dispatch| repo_workspace
  repo_geometry -->|ci-evidence-dispatch| repo_workspace
  repo_core -->|ci-evidence-dispatch| repo_workspace
  repo_renderer_svg -->|ci-evidence-dispatch| repo_workspace
  repo_language_service -->|ci-evidence-dispatch| repo_workspace
  repo_remark_relgeo -->|ci-evidence-dispatch| repo_workspace
  repo_remark_relgeo_hl -->|ci-evidence-dispatch| repo_workspace
  repo_cli -->|ci-evidence-dispatch| repo_workspace
  repo_playground -->|ci-evidence-dispatch| repo_workspace
  repo_relgeo_github_io -->|ci-evidence-dispatch| repo_workspace
  repo_mcp -->|ci-evidence-dispatch| repo_workspace
  repo_flutter -->|ci-evidence-dispatch| repo_workspace
  repo_workspace -->|accepted-baseline-selector| repo_flutter
```
<!-- END GENERATED REPOSITORY DEPENDENCY GRAPH -->

## Dependency revision policy

Every consumer should use the **latest accepted dependency graph**. “Latest”
means the newest graph promoted after its required validation gates pass, not
the newest commit on a child repository's `main` branch. Generated root sync
PRs may auto-merge after those required checks pass; human approval is not a
separate gate for this solo-maintainer workflow. A consumer
must not keep a manually maintained child SHA in its workflow or silently
resolve a floating branch during a release/deployment build.

The intended revision flow is:

1. a child CI reports a candidate revision;
2. root sync proposes that revision in a clean, reviewable root baseline PR;
3. root gates, including affected consumer candidate builds, validate the graph;
4. after required checks pass, the root baseline is accepted automatically and
   downstream builds resolve their exact child revisions and package versions
   from that accepted baseline;
5. build provenance records the root baseline SHA, every resolved repository
   SHA, package versions, and artifact digests actually consumed.

Exact SHAs in a baseline, lockfile, or run record are required for
reproducibility. The rule removes separately hand-maintained workflow pins; it
does not replace exact revision evidence with a floating `main` reference.
Consumer lockfiles remain exact and frozen, but automation refreshes them from
the latest accepted package set and validates the consumer before deployment.
Until baseline freshness is repaired, the repository cannot claim that any
workflow has consumed the latest accepted graph.

The baseline's root provenance uses a non-self-referential meaning: the
manifest's `rootRevision` is the preparation-base revision immediately before
the manifest is written. Synchronization checkers require that revision to be
an ancestor of the checked-out root, not equal to the commit containing the
manifest. Post-commit CI evidence records the exact root SHA that contains and
was tested with the manifest. The Phase 0 implementation updates the writer
and synchronization checkers to follow that rule. Child gitlink/manifest
equality remains an essential invariant.

## 1. Repository inventory

| Repository | Role | Dependency surface |
| --- | --- | --- |
| `workspace` | Root coordinator, submodule pins, baseline, compatibility policy, fixtures, scripts, root CI | Coordinates all children; it is not an application runtime dependency. |
| `spec` | Normative RelGeo DSL contract | Defines behavior implemented by TS packages, Flutter, and MCP-facing tools. |
| `geometry` | Low-level analytical 2D geometry | Runtime foundation for `core` and `renderer-svg`. |
| `core` | Parse, validate, resolve, query, and produce resolved scenes | Runtime foundation for CLI, Markdown preview, and Playground. |
| `renderer-svg` | Render resolved scenes to SVG | Runtime consumer of `geometry`; consumer-facing renderer for CLI, Markdown preview, and Playground. |
| `language-service` | DSL diagnostics, completion, schema/intelligence | Peer contract with `core`; used by Playground and highlighting plugin. |
| `remark-relgeo` | Markdown preview/embed plugin | Runtime consumer of `core` and `renderer-svg`; used by website build. |
| `remark-relgeo-hl` | Markdown source highlighting plugin | Peer consumer of `language-service`; used by website build. |
| `cli` | Terminal command surface | Runtime consumer of `core` and `renderer-svg`. |
| `playground` | Browser IDE | Runtime consumer of `core`, `language-service`, and `renderer-svg`; its built artifact is included in Pages. |
| `relgeo.github.io` | Astro docs site and Pages deployment | Uses both remark plugins, the spec source, the Playground build artifact, and the workspace compatibility contract. |
| `mcp` | Pure-Dart MCP contracts and protocol-independent router | No RelGeo package runtime dependency; host callbacks supply language/runtime behavior. |
| `flutter` | Desktop/web workbench and MCP host | Path-depends on `mcp`; bundles a snapshot of `spec/id`; validates behavior against shared workspace fixtures. |

## 2. TypeScript package runtime and peer graph

Solid arrows show runtime package dependencies. Dotted arrows show peer
dependencies that a consumer/host must provide. `spec` is shown as a contract
source, not as an importable package.

```mermaid
flowchart LR
  spec["spec<br/>normative DSL contract"]
  geometry["geometry<br/>@relgeo/geometry"]
  core["core<br/>@relgeo/core"]
  renderer["renderer-svg<br/>@relgeo/renderer-svg"]
  language["language-service<br/>@relgeo/language-service"]
  remark["remark-relgeo<br/>@relgeo/remark-relgeo"]
  highlight["remark-relgeo-hl<br/>@relgeo/remark-relgeo-hl"]
  cli["cli<br/>@relgeo/cli"]
  playground["playground<br/>relgeo-playground"]
  website["relgeo.github.io<br/>relgeo-docs-site"]

  spec -. "normative behavior" .-> geometry
  spec -. "normative behavior" .-> core
  spec -. "normative behavior" .-> language
  geometry -->|runtime| core
  geometry -->|runtime| renderer
  core -. "peer contract" .-> language
  core -->|runtime| cli
  renderer -->|runtime| cli
  core -->|runtime| remark
  renderer -->|runtime| remark
  language -. "peer contract" .-> highlight
  core -->|runtime| playground
  language -->|runtime| playground
  renderer -->|runtime| playground
  remark -->|site dependency| website
  highlight -->|site dependency| website
```

Important scope note: the arrows above summarize direct declared
`dependencies`/`peerDependencies` and the normative contract. External npm
packages such as `js-yaml`, Astro, React, and CodeMirror are omitted from this
cross-repository graph.

## 3. Development, build, and release dependencies

These edges matter to CI and release sequencing but are not runtime imports.

```mermaid
flowchart LR
  core["core"]
  renderer["renderer-svg"]
  root["workspace pnpm workspace"]
  fixtures["workspace shared fixtures"]
  flutter["flutter"]
  mcp["mcp"]
  spec["spec/id normative Markdown"]

  renderer -. "core declares renderer as devDependency" .-> core
  core -. "renderer declares core as devDependency" .-> renderer
  root -->|pnpm workspace links| core
  root -->|pnpm workspace links| renderer
  fixtures -->|staging + conformance runner| flutter
  spec -->|snapshot sync: spec/id to assets| flutter
  mcp -->|Dart path dependency ../mcp| flutter
```

The `core` ↔ `renderer-svg` cycle is **dev-only**: each package lists the other
as a development dependency for its own test/build workflow. The runtime graph
remains directed (`geometry` → `core`/`renderer-svg` → consumers). Do not infer
that a runtime package should import another package merely from this test
cycle.

The root `pnpm-workspace.yaml` includes the nine Node packages/apps listed there.
It does not make Flutter, MCP, or spec members of the pnpm package graph; those
are coordinated through gitlinks, Dart tooling, the snapshot helper, and the
conformance runner.

## 4. Contract, artifact, and deployment graph

```mermaid
flowchart TD
  spec["spec repository<br/>spec/id"]
  root["workspace<br/>gitlinks + baseline + compatibility matrix"]
  fixtures["workspace fixtures<br/>scene / diagnostics / SVG expectations"]
  ts["TypeScript package and consumer gates"]
  flutter["Flutter conformance and workbench"]
  mcp["MCP tools/resources"]
  playground["Playground source + build"]
  site["website build"]
  deploy["GitHub Pages artifact + public smoke"]
  npm["npm packages + registry verification"]

  spec -->|normative source| root
  spec -->|snapshot input| flutter
  spec -->|website docs input| site
  root -->|pins + compatibility contract| ts
  root -->|stages shared fixtures| flutter
  root -->|baseline and provenance policy| site
  fixtures -->|conformance| ts
  fixtures -->|conformance| flutter
  flutter -->|host supplies spec index to router| mcp
  mcp -->|host-only Dart dependency| flutter
  ts -->|built package artifacts| playground
  ts -->|Markdown plugins| site
  playground -->|dist artifact copied into site| site
  site --> deploy
  ts -->|release order and package audits| npm
  npm -->|public consumer gate| root
  deploy -->|public URL smoke evidence| root
```

Contract and fixture arrows represent validation/behavioral coupling, not source
imports. In particular, Flutter has its own Dart implementation; it does not
load `@relgeo/core` or `@relgeo/renderer-svg`. Shared fixtures compare bounded
behavior across implementations. MCP's router likewise receives host callbacks
for core, language-service, or renderer behavior instead of depending on those
packages directly.
Flutter supplies the spec index to MCP from the bundled offline snapshot; MCP
does not import Flutter or read the asset itself.

## 5. Direct edge register

| From | To | Type | Evidence/source | Automation consequence |
| --- | --- | --- | --- | --- |
| `geometry` | `core` | npm runtime dependency (`@relgeo/geometry`) | `core/package.json` | Build/test geometry before Core consumers; verify package line and tarball. |
| `geometry` | `renderer-svg` | npm runtime dependency (`@relgeo/geometry`) | `renderer-svg/package.json` | Geometry changes can affect renderer and every renderer consumer. |
| `core` | `language-service` | npm peer dependency; also dev dependency for tests | `language-service/package.json` | Test language-service against the Core line/API it declares. |
| `renderer-svg` | `core` | `core` declares renderer as npm dev dependency | `core/package.json` | Preserve and understand the dev-only cycle; do not mistake it for runtime order. |
| `core` | `renderer-svg` | `renderer-svg` declares core as npm dev dependency | `renderer-svg/package.json` | Preserve and understand the dev-only cycle; do not mistake it for runtime order. |
| `core`, `renderer-svg` | `cli` | npm runtime dependencies | `cli/package.json` | CLI integration/release follows both public packages. |
| `core`, `renderer-svg` | `remark-relgeo` | npm runtime dependencies | `remark-relgeo/package.json` | Markdown preview consumer must be checked when Core/render output contracts change. |
| `language-service` | `remark-relgeo-hl` | npm peer dependency; also dev dependency | `remark-relgeo-hl/package.json` | Highlighting consumer must resolve a compatible language-service. |
| `core`, `language-service`, `renderer-svg` | `playground` | npm runtime dependencies | `playground/package.json` | Browser app consumes the same public compatibility line and needs browser/build checks. |
| `remark-relgeo`, `remark-relgeo-hl` | `relgeo.github.io` | npm build dependencies | `relgeo.github.io/package.json` | Website build validates plugin-to-site integration. |
| `playground` | `relgeo.github.io` | build artifact dependency | `relgeo.github.io/.github/workflows/pages.yml` | Pages resolves the exact Playground SHA from the accepted root baseline and records observed/baseline revisions in build provenance. |
| `spec` | `relgeo.github.io` | normative documentation build input | Pages workflow sets `RELGEO_SPEC_PATH` to the checked-out `spec/id` | A spec change requires a site build and documentation artifact check. |
| `spec` | `flutter` | generated offline asset snapshot | `scripts/sync-flutter-spec-snapshot.mjs`; `flutter/pubspec.yaml` | Spec edits require snapshot sync/check and Flutter asset tests before release. |
| `workspace fixtures` | TypeScript consumers and Flutter | cross-language conformance input | `scripts/run-conformance-fixtures.mjs`, `scripts/run-flutter-conformance.mjs` | Fixture changes fan out to the declared consumer matrix; this is not a runtime dependency. |
| `mcp` | `flutter` | Dart path dependency (`../mcp`) | `flutter/pubspec.yaml` | MCP contract/DTO changes require Flutter host bridge compatibility checks. |
| `workspace` | all child repositories | orchestration/gitlink/baseline relationship | `.gitmodules`, root gitlinks, `docs/integration-baseline.json` | Child source remains child-owned; root sync/rebaseline must bind all revisions in one graph. |
| `workspace` | `relgeo.github.io` Pages workflow | accepted dependency graph and compatibility policy | `relgeo.github.io/.github/workflows/pages.yml`, root `.github/workflows/integration.yml` | On successful root `verify` after a push to main, root dispatches Pages with that exact root SHA; Pages resolves child revisions from its baseline/gitlinks. |

## 5.1 Change propagation matrix

This matrix answers the automation question: after a change in the left-hand
repository is validated, which downstream surface must be refreshed or
revalidated? “Current trigger” describes the workflows found in this checkout,
not a promise that provider-side execution has recently passed.

| Change starts in | Downstream surfaces to refresh/revalidate | Current propagation |
| --- | --- | --- |
| `spec` | Language-contract checks and fixtures; Flutter's bundled `spec/id` snapshot; website language-spec pages; root spec gitlink, compatibility matrix, and baseline. | **Coordinator implemented; provider-tested through replay.** Successful spec CI triggers a snapshot update in Flutter; successful Flutter CI then starts one root sync PR that promotes both gitlinks and `contract.specRevision`. PR #31 merged, Integration #46356636638 and Pages #46356974499 passed. The provider test replayed a workflow-only spec revision; the first natural normative-content change is still needed to prove that trigger. |
| `geometry` | `core` and `renderer-svg`; then their CLI, Markdown, Playground, and Flutter conformance consumers as applicable; registry release and affected consumer lockfiles. | **Child-to-root provider path proven.** CI runs lint/build, notifier dispatches the validated main SHA, and sync PR #24 auto-merged. Consumer package publication/lockfile refresh remains separate and incomplete. |
| `core` | `language-service` peer contract, CLI, `remark-relgeo`, Playground; Flutter behavioral parity through shared fixtures; affected consumer lockfiles and release records. | **Child-to-root provider path proven.** CI runs lint/build, notifier dispatches the validated main SHA, and sync PR #30 auto-merged. Transitive consumer refresh remains incomplete. |
| `renderer-svg` | CLI, `remark-relgeo`, Playground; website through the remark plugin dependency tree; Flutter parity only where shared fixture semantics cover the change. | **Child-to-root provider path proven.** CI runs lint/build, notifier dispatches the validated main SHA, and sync PR #25 auto-merged. Website/Playground lockfiles may still select older published packages. |
| `language-service` | Playground and `remark-relgeo-hl`; website through the highlighting plugin; peer compatibility and affected lockfiles. | **Child-to-root provider path proven.** CI runs lint/build, notifier dispatches the validated main SHA, and sync PR #27 auto-merged. Transitive consumer refresh remains incomplete. |
| `cli` | CLI package tests, release order, registry verification, and root baseline. No deployed web consumer is declared. | **Child-to-root provider path proven.** CI checks available lint/build scripts and sync PR #26 auto-merged; package release remains a separate manual boundary. |
| `remark-relgeo` | Website Markdown preview build/content assertions and website lockfile; package release and root baseline. | **Child-to-root provider path proven.** CI runs lint/build, notifier dispatches the validated main SHA, and sync PR #28 auto-merged. Website package lockfile refresh/release remains incomplete. |
| `remark-relgeo-hl` | Website highlighting build/content assertions and website lockfile; peer `language-service` compatibility. | **Child-to-root provider path proven.** CI runs lint/build, notifier dispatches the validated main SHA, and sync PR #29 auto-merged. Website package lockfile refresh/release remains incomplete. |
| `playground` | Root gitlink/baseline, root integration/browser checks, Playground's package lock when dependencies change, then website `dist/playground`, Pages deployment, and public smoke. | **Provider proven.** Playground CI/notifier updates the root candidate; accepted root `d34c975` caused Pages #46356974499 to build/deploy the exact accepted Playground SHA, with matching provenance and public smoke success. |
| `relgeo.github.io` | Site build, content/artifact/provenance checks, Pages deploy, public URL smoke. | **Provider proven.** Successful website main validation dispatched its SHA and root sync accepted it. Pages #46356974499 built/deployed that exact site plus accepted Playground/spec revisions, then passed public smoke. |
| `mcp` | Root gitlink/baseline, root Flutter integration, Flutter `relgeo_mcp` path consumer and desktop host bridge. | **Provider proven.** MCP CI/notifier and sync PR #19 accepted its revision; Integration #46356636638 passed Flutter integration on root `d34c975`. |
| `flutter` | Root gitlink/baseline, shared fixture conformance, Linux/macOS/Windows checks, and desktop release workflow when its release trigger applies. | **Provider proven.** Flutter CI/notifier and sync PR #21 accepted its revision; Integration #46356636638 passed all Flutter gates on root `d34c975`. |
| `workspace` | Compatibility/baseline validation, all submodule integration jobs, public consumer gate, Pages compatibility input, and evidence/capability reports. | **Provider proven for the latest accepted graph.** Root `d34c975` passed Integration #46356636638; Pages #46356974499 used that exact root revision and matching website/Playground/spec provenance, then deployed and passed public smoke. |

### Consumer lockfiles are revision pins too

The `^0.5.0` ranges in consumer manifests do not make a frozen install move to
the newest compatible patch. A `pnpm-lock.yaml` continues to select its recorded
version until the consumer lockfile is refreshed and reviewed. In this checkout,
the baseline declares `core@0.5.3`, `geometry@0.5.1`, `renderer-svg@0.5.1`, and
`language-service@0.5.2`, while the Playground lockfile still selects
`geometry@0.5.0` and `renderer-svg@0.5.0`; the website lockfile selects
`core@0.5.0`, `geometry@0.5.0`, `renderer-svg@0.5.0`, and
`language-service@0.5.0`. This is a static manifest/lockfile comparison, not a
fresh install or public runtime result.

The root public integration runner temporarily pins RelGeo packages to the
baseline versions in its isolated consumer check. That check is useful for
compatibility, but it does not rewrite the committed Playground or website
lockfile and therefore cannot by itself update the deployed consumer graph.
Automation must include a reviewable lockfile refresh for each affected
consumer, followed by that consumer's own build/artifact checks. The lockfile
is an exact, generated record of the accepted package set; the workflow must
not contain a second hand-maintained package-version or child-SHA selection.

The consumer lockfile coordinator is implemented in
`.github/workflows/refresh-published-consumer-lockfiles.yml`. It waits for a
completed release record, verifies that each changed exact package version is
available from npm, computes transitive consumers from this graph, and selects
only accepted consumers with a committed `pnpm-lock.yaml`. It opens one
App-authored PR per consumer and updates only that lockfile. The coordinator
waits for the consumer's pull-request workflows before requesting auto-merge;
GitHub still enforces that repository's required checks and review rules. Its
branch key is stable for a release, consumer, and package-version set, so a
manual rerun updates the same PR instead of opening another one. Release
`0.5.2` is now recorded as completed after owner approval, successful CI and
public smoke, and verification that the already-published npm versions match
the recorded source revisions. Completion triggers the provider refresh; see
Sub-plan 15 for the run and consumer PR outcomes.

## 5.2 Accepted graph propagation contract

The target state uses the exact root commit of the accepted baseline as the
selector for all downstream work:

- **Pages:** a root baseline merge that changes `playground` or `spec` emits a
  refresh event carrying the root commit SHA. Pages checks out that root
  revision, reads the corresponding child revisions, builds the Playground and
  website, deploys, then records the public smoke result against the same
  revision tuple.
- **Flutter standalone CI:** its MCP sibling checkout resolves the MCP SHA
  from the accepted root baseline instead of the literal refs currently in
  `flutter-ci.yml` and `desktop-release.yml`; each run records the root SHA and
  MCP SHA used.
- **Node package consumers:** after a package release is verified and promoted
  in the accepted baseline, automation updates the lockfile(s) of affected
  consumers such as Playground and the website. Frozen install, build,
  conformance, and artifact checks must pass before that consumer graph is
  deployed.
- **Other child repositories:** a validated child SHA is not consumed by
  downstream jobs until it is part of the accepted root graph. Repositories
  without an automated child dispatch use the documented reviewable sync path
  until their ownership-specific CI integration is added.

No consumer is allowed to jump directly from child `main` to production. A
failed or unverified candidate leaves the currently deployed graph intact. A
new accepted graph advances the consumer; the deployment record makes clear
which accepted graph is live.

The graph checker computes a **transitive impact closure** from changed nodes.
Root Integration now derives the changed nodes from the root commit diff,
uploads an edge/action report, and provider run [#46359553216](https://github.com/relgeo/workspace/actions/runs/46359553216)
confirmed the artifact with 287/287 graph checks passing. For an explicit
changed-node set, run
`node scripts/check-repository-dependency-graph.mjs --changed=geometry` to see
the affected repositories and aggregated `onChange` actions. The coordinator
does not yet fan out downstream validations/refresh PRs from that report. The
next implementation step is to connect this existing graph calculation to
downstream consumer automation so propagation policy stays in one place
instead of adding manually maintained triggers for each repository pair.

### No-drift promotion invariant

The quoted class of failure (`baseline child revision != root gitlink`) must not
appear on an accepted root baseline or a downstream consumer run. The sync
controller must stage the exact child gitlink and regenerate the matching
baseline entry in the same reviewable root change. A required root gate checks
all registered children against the candidate commit before merge. It must
cover every registered submodule, not only the current three child-CI
dispatchers. Where a child does not yet emit validated CI evidence, a
maintainer-reviewed sync path must still update its pointer and baseline
together.

The verifier remains fail-closed for an invalid candidate: it may report a
mismatch on that candidate PR, but the mismatch must be repaired in the sync
flow before merge and must never reach the accepted baseline or a later
deployment. An accepted baseline is therefore atomic with its gitlinks, not a
best-effort snapshot updated on a separate schedule.

## 6. Release order is not the full dependency graph

`docs/compatibility-matrix.json` declares a release sequence:

```text
spec → geometry → core → renderer-svg → language-service
     → remark-relgeo-hl → remark-relgeo → cli → playground → relgeo.github.io
```

This is an operational release order for compatibility review. It is a
**linearization**, so it may order packages that do not have a direct runtime
edge between them. The table and diagrams above are the direct dependency view;
the compatibility matrix remains the source for release policy and package
version checks. MCP and Flutter are intentionally outside the npm package
release sequence; Flutter consumes MCP through Dart path dependency and follows
its own desktop/workbench release policy.

## 7. Orchestration and automation boundaries

The intended automation graph is:

```mermaid
flowchart LR
  childci["Eligible child CI run"] --> dispatch["Validated repository_dispatch"]
  dispatch --> sync["Root sync workflow<br/>exact SHA + clean checkout"]
  sync --> pr["Reviewable root sync PR"]
  pr --> gates["Root integration jobs<br/>same PR graph"]
  gates --> evidence["Joined run evidence"]
  pr --> pages["Pages build/deploy workflow<br/>explicit input pins"]
  pages --> public["Deployment smoke + URL"]
  gates --> capability["Capability evidence review"]
  public --> capability
```

At the reviewed checkout, four existing pilot children and seven package
children send root sync dispatches after successful main CI (11 direct source
paths). `spec` uses a relay: source CI generates the Flutter snapshot, Flutter
CI sends its validated revision, and root intake independently validates the
spec CI before staging both gitlinks and the compatibility matrix in one PR.
PR #31 provider-tested this sequence using a manual replay of a workflow-only
spec revision; a normative-content push has not yet exercised the natural
trigger. Root integration has local/public and Flutter platform jobs. Website Pages uses explicit checkouts
of Playground, spec, and workspace compatibility input. The sync workflow also
dispatches Integration explicitly while the PR itself triggers Integration;
choose one authoritative trigger or deduplicate the two runs before using run
counts or status as automation
signals. The public integration job currently depends on `verify`, so it does
not provide independent evidence after a failed `verify` job.

### 7.1 Playground-to-Pages refresh

Playground is part of the deployed documentation site as a built artifact under
`dist/playground`. Therefore an accepted Playground revision must fan out to a
new Pages build and deployment for the visible playground to update. This is a
required downstream dependency, not merely a documentation relationship.

The intended pilot chain is now represented in the working tree:

1. `workflow_run` sends Playground's successful completed main CI run to root.
2. Root verifies that exact run/SHA and proposes a gitlink/baseline PR.
3. The root PR must pass Integration and be accepted.
4. A successful root `verify` after the main push dispatches Pages with the
   exact root SHA. Pages checks out Playground, spec, and website revisions
   recorded by that accepted baseline, builds Playground, and assembles its
   artifact under `dist/playground`.
5. Pages deploys and performs its public smoke check.

The code change removes the second, manually maintained Pages SHA source. This
chain is not yet proven on GitHub Actions; owner protection/merge behavior and
the first actual provider run remain rollout checks.

Target flow:

```mermaid
flowchart LR
  ci["Playground CI validates SHA"] --> sync["Root sync PR updates gitlink + baseline"]
  sync --> rootgate["Root gates validate exact graph"]
  rootgate --> merge["Maintainer merges root baseline PR"]
  merge --> event["Root sends Pages refresh event with exact root SHA"]
  event --> resolve["Pages reads Playground/spec pins from that root baseline"]
  resolve --> build["Pages builds site + Playground artifact"]
  build --> deploy["Deploy Pages"]
  deploy --> smoke["Public smoke records URL + deployed revision"]
```

The root baseline should be the single source for the deployed Playground and
spec revisions. The Pages refresh event must identify an exact accepted root
commit; the site must then check out the Playground and spec SHAs from that
commit's baseline, record all three revisions and artifact digests, run its
existing Pages provenance/artifact checks, deploy, and smoke-test the resulting
public URL. The event must not select `main` or resolve a floating child branch
at build time. Cross-repository dispatch needs a narrowly scoped provider
identity and must be idempotent for a given root revision.

This event, manifest-driven checkout, and evidence join are **not implemented
yet**. They belong in the end-to-end automation plan as a dedicated acceptance
path: one successful validated Playground change should reach a tested Pages
artifact and deployed URL after the root graph is accepted. Root validation
should remain reviewable; the deployment after acceptance can be automatic.

## 8. Revision and freshness caveat

This graph describes declared architecture, not a claim that the current
baseline, child CI, Pages deployment, or public package versions were verified
together. The initial static review snapshot on 2026-11-29 found:

- workspace `HEAD` is `388d7fa43937b89cb9fe1ccd340b462de20caf7`;
- `docs/integration-baseline.json` recorded root revision
  `492c19a875196140fd4a5f86e760153706704e9c`;
- the `relgeo.github.io` gitlink was
  `f5af58390b7033c0232a09521cc15a2d4e7f8376`, while the baseline recorded
  `38ba57c12cb3421c06860c0e86e3a772cd2d8476`;
- the cross-repository capability snapshot still cites root
  `296f6881896577bc27f711f27285a07f8dc3bac1`;
- the Pages workflow pins the workspace compatibility input at
  `c9db663ecc488c05b5d9949263a82238d01621c1`.

The initial workflow scan found literal child SHAs in both Flutter workflow
files and literal Playground/spec/workspace SHAs in Pages. The current working
tree replaces those workflow literals with accepted-baseline resolution and
checks baseline revisions against root gitlinks. Historical evidence and
release records may still contain fixed revisions by design: those records
describe what was actually built at that time and are not moving workflow pins.

As Phase 0 implementation, the baseline has since been regenerated in the
working tree from the checked-out gitlinks: all 12 child revisions match, and
`rootRevision` now records the preparation base
`388d7fa43937b89cb9fe1ccd340b462de20caf7d`. The change is not yet committed or
backed by a fresh provider run. Capability and Pages evidence still need
reconciliation on one exact root/child tuple. Do not treat the graph's presence
or local baseline regeneration as proof of a current integration or deployment.

## 9. Sources of truth and update rules

Use this document as the joined architecture view. When an edge changes, update
the owning source first, then update this graph:

1. **Code package edges:** each child `package.json` or `pubspec.yaml` is
   authoritative for runtime, peer, dev, and path dependencies; the registry
   records those edges and the graph checker verifies declared npm edges.
2. **Normative contract edges:** `spec/id/` is the language source of truth;
   compatibility decisions remain in `docs/compatibility-matrix.json` and
   relevant decision records.
3. **Build/deploy edges:** the child/root GitHub workflow is authoritative for
   checkout SHAs, artifact assembly, and deployment boundaries.
4. **Cross-language conformance:** root fixture manifests and the staging/
   runner scripts define which behavior is compared across TypeScript and
   Flutter.
5. **Repository registration:** `.gitmodules`, root gitlinks, and
   `docs/integration-baseline.json` define the registered repository graph and
   the exact revisions under review; the graph checker requires its node set to
   match `.gitmodules`.

This document is a derived human-readable view. When an edge changes, update
the owning source, then the machine-readable registry and its projection. It
must not replace manifest,
workflow, lockfile, or baseline validation, and it must not silently turn a
contract/build relationship into a runtime dependency.
