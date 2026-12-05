# Workflow evidence ledger

The ledger is the durable index for sanitized workflow proof records. Its
record formats are defined by [`schema-v1.json`](./schema-v1.json),
[`schema-v2.json`](./schema-v2.json), and [`schema-v3.json`](./schema-v3.json).
Existing schema versions are preserved; new record fields require a new
version.
`pnpm run evidence:ledger:check` validates the records checked into this
directory. Root Integration runs that command.

## Current records

[`release-0.5.2-root-integration.json`](./release-0.5.2-root-integration.json)
records the successful root Integration run associated with the 0.5.2
downstream refresh. The record intentionally limits its claim: it does not
stand in for the separate consumer CI, Pages deployment, or public smoke
proofs. Those references remain in [`../../releases/0.5.2.json`](../../releases/0.5.2.json)
until each stage receives its own ledger record.

[`pages-retention-90d.json`](./pages-retention-90d.json) records the accepted
Pages build and deployment after enabling 90-day Pages artifact retention.
The provider reported expiry at `2027-02-28T09:04:22Z`.

[`pages-deployment-46476791619.json`](./pages-deployment-46476791619.json)
records the deployment dispatched by Root Integration after merge commit
`cd041a4fa5235d0532329736b24b714ebb3422a2`. The website deployment and public
smoke passed; its evidence was ingested automatically and merged in [PR #84](https://github.com/relgeo/workspace/pull/84).

[`pages-deployment-46476791619.json`](./pages-deployment-46476791619.json)
records the deployment dispatched by Root Integration after merge commit
`cd041a4fa5235d0532329736b24b714ebb3422a2`. The website deployment and public
smoke passed; its evidence was ingested automatically and merged in [PR #84](https://github.com/relgeo/workspace/pull/84).

[`root-retention-90d.json`](./root-retention-90d.json) records the first
post-merge root Integration with the updated workflow retention. Provider
metadata showed all five root artifacts expiring at `2027-02-28T09:18:41Z`.

[`integration-46476145225.json`](./integration-46476145225.json) records the
first full main Root Integration after the Pages-surface/planning scope update.
Linux, Windows, macOS, Flutter conformance, public integration, and candidate
Pages verification all passed; its five provider artifacts are retained for 90
days. It was ingested automatically and merged through [PR #86](https://github.com/relgeo/workspace/pull/86).

Successful Root Integration `push` runs on `main` are ingested by
`.github/workflows/ingest-root-integration-evidence.yml`. The first provider
replay completed end-to-end: Root Integration run
[#46399307619](https://github.com/relgeo/workspace/actions/runs/46399307619)
triggered ingestion run
[#46400222540](https://github.com/relgeo/workspace/actions/runs/46400222540),
which created [PR #40](https://github.com/relgeo/workspace/pull/40). The PR
passed all required checks and auto-merged as `51d8fe520fb2d17714232b1f9a3bd245f5089399`.
Its record, [`integration-46399307619.json`](./integration-46399307619.json),
captures five provider artifacts with their digest and 90-day expiry metadata.
Runs that accept a ledger JSON change are skipped to prevent a recursive
ingestion loop. The first anti-loop attempt did not recognize a merge commit;
duplicate PR #41 was closed before merge, and the guard now compares against
the first parent. This correction is provider-verified: after PR #43's record
was merged, Root Integration run
[#46406065262](https://github.com/relgeo/workspace/actions/runs/46406065262)
triggered ingestion run
[#46407242381](https://github.com/relgeo/workspace/actions/runs/46407242381).
The guard detected the new ledger JSON and skipped record creation and PR
opening. This Root Integration connector is provider-verified.

Pages deployment ingestion is also provider-verified: deployment
[#46416703071](https://github.com/relgeo/relgeo.github.io/actions/runs/46416703071)
sent notifier [#46416850598](https://github.com/relgeo/relgeo.github.io/actions/runs/46416850598);
root ingestion [#46416893563](https://github.com/relgeo/workspace/actions/runs/46416893563)
verified its run and artifact, then opened Pages evidence [PR #50](https://github.com/relgeo/workspace/pull/50).
The record [`pages-deployment-46416703071.json`](./pages-deployment-46416703071.json)
was merged after all required checks passed. Release validation ingestion is now
provider-verified for release 0.5.2; cross-stage replay remains separate work.
Child CI provider replay is now proven for Playground
run [#46377389628](https://github.com/relgeo/playground/actions/runs/46377389628):
root intake [#46429766334](https://github.com/relgeo/workspace/actions/runs/46429766334)
created ledger evidence merged in [PR #56](https://github.com/relgeo/workspace/pull/56).

Child CI ingestion is implemented in
`.github/workflows/ingest-child-ci-evidence.yml`. It reuses the successful
child dispatches already sent to workspace, independently checks the canonical
run, exact attempt, completed job outcomes, and provider artifact metadata, and
opens an append-only ledger PR. A manual exact-run replay path is available for
provider validation without changing child source. Child CI evidence records
use schema v3 and explicitly do not claim root synchronization or downstream
deployment. The first provider replay is recorded in
[`child-playground-46377389628-1.json`](./child-playground-46377389628-1.json).
A natural `spec` workflow-only event is now provider-proven: child run
[#46438892210](https://github.com/relgeo/spec/actions/runs/46438892210) triggered
notifier [#46438951797](https://github.com/relgeo/spec/actions/runs/46438951797),
root intake [#46439000043](https://github.com/relgeo/workspace/actions/runs/46439000043),
and merged evidence [PR #60](https://github.com/relgeo/workspace/pull/60). The
owner merged this append-only record while macOS had no runner assigned; all
other root checks passed. This is not evidence of a full macOS root gate.
Natural events from normative spec edits and the other children, plus
standardized toolchain evidence, remain incomplete.

## Scope-aware Root Integration

Root Integration classifies changed paths before starting the more expensive
jobs:

- **Evidence-only:** when every changed path is a non-schema JSON record under
  this ledger, `verify` still checks the compatibility matrix, repository
  dependency graph, Flutter snapshot, release decision, evidence schema, and
  append-only history. Platform builds, integration builds, public registry,
  and Pages candidate checks are skipped. On `main`, the Refresh Pages job
  exits at its ledger-only guard without creating a token or dispatching Pages.
- **Planning-doc-only:** when every changed path is a Markdown file directly
  under `docs/plans/`, or the ledger index `docs/evidence/ledger/README.md`,
  `verify` still checks the static compatibility, graph, baseline,
  release-record, and ledger contracts. Product builds, public registry
  integration, and Pages candidate checks are skipped. A push to `main` also
  skips Pages dispatch because these files are not part of the published site
  graph.
- **Pages-surface-only:** when the changed paths are limited to the root
  `playground` and/or `relgeo.github.io` submodule pointers, plus the generated
  `docs/integration-baseline.json` that may accompany those pointer updates,
  `verify` installs the workspace, builds the package outputs required by
  those consumers, then builds and verifies the Playground/doc-site candidate,
  including Playground browser checks and Pages provenance/artifact checks. A
  baseline-only change does not qualify and stays full scope. Flutter platform
  builds, the broader local integration suite, npm tarball audit, and public
  registry gate are skipped. A push to `main` still dispatches Pages for the
  accepted graph.
- **Full:** all other changes and manual `workflow_dispatch` runs execute the
  complete gate. Missing revisions or an empty/unavailable diff fail safe to
  this scope.

The evidence-only path is provider-verified by evidence PRs [#64](https://github.com/relgeo/workspace/pull/64),
[#65](https://github.com/relgeo/workspace/pull/65), and [#69](https://github.com/relgeo/workspace/pull/69):
each passed `verify` and skipped platform/public/Pages jobs. The planning-doc
classifier is provider-verified: plan-only PR [#80](https://github.com/relgeo/workspace/pull/80)
selected `planning` and passed `verify` in run
[#46473554529](https://github.com/relgeo/workspace/actions/runs/46473554529);
the post-merge run [#46473701489](https://github.com/relgeo/workspace/actions/runs/46473701489)
also selected `planning`, passed `verify`, skipped Flutter/public jobs, and
skipped Pages dispatch. PR [#82](https://github.com/relgeo/workspace/pull/82)
added the ledger README to the planning classifier, but that PR changed the
workflow and therefore correctly selected `full`. The README path together
with a planning document is now provider-verified by PR
[#85](https://github.com/relgeo/workspace/pull/85): run
[#46477858379](https://github.com/relgeo/workspace/actions/runs/46477858379)
selected `planning`, passed `verify`, and skipped Flutter/public/Pages jobs.
Main run [#46478096348](https://github.com/relgeo/workspace/actions/runs/46478096348)
also passed `verify` and skipped Pages token creation and dispatch. The
Pages-surface classifier still awaits the next natural Playground/doc-site sync
PR. The full run
[#46454588277](https://github.com/relgeo/workspace/actions/runs/46454588277)
also completed successfully while a Pages evidence merge arrived. Later, the
shared concurrency group allowed a queued macOS job to be cancelled when another
main push arrived. PR [#75](https://github.com/relgeo/workspace/pull/75) gives
each non-PR run its own group; full main run
[#46469435073](https://github.com/relgeo/workspace/actions/runs/46469435073)
passed while a prior legacy run was still queued. PR updates still cancel
superseded runs on that PR to avoid wasting runner time.

## Current limitations

- Root Integration checks record shape, deterministic proof IDs, duplicate IDs,
  valid `supersedes` references, and rejects self-links and cycles in the
  supersession graph. It also rejects modification or deletion of existing
  ledger JSON records. These structural checks do not yet prove that a
  supersession represents a valid cross-stage lifecycle transition.
- Automated ingestion is provider-verified for successful Root Integration
  push runs on `main`, Pages deployment/public smoke, Playground exact-run replay,
  and the natural `spec` workflow-only event. Coverage of other child events
  and complete cross-stage replay remains open.
- Child workflow toolchain declarations are not yet standardized. A valid
  child record proves only the provider-reported run, listed jobs, and artifact
  metadata; it does not infer toolchain versions from logs or package files.
- Pages refresh is skipped for a ledger-only merge; this post-merge behavior is
  provider-verified by Refresh Pages job
  [#141846782569](https://github.com/relgeo/workspace/actions/runs/46417915626/job/141846782569),
  which skipped App-token creation and Pages dispatch after PR #50. An
  additional Pages deployment
  [#46417754616](https://github.com/relgeo/relgeo.github.io/actions/runs/46417754616)
  had already been dispatched before the guard merged; ingestion
  [#46417955718](https://github.com/relgeo/workspace/actions/runs/46417955718)
  created separate evidence PR #51, which auto-merged after required checks.
  post-merge Refresh Pages job
  [#141850936207](https://github.com/relgeo/workspace/actions/runs/46419203858/job/141850936207)
  again skipped App-token creation and Pages dispatch for the ledger-only
  change.

Release validation ingestion is provider-verified. Replay
[#46522335228](https://github.com/relgeo/workspace/actions/runs/46522335228)
validated completed release `0.5.2`, confirmed its changed package versions on
the npm registry, and uploaded the exact-run candidate artifact. Intake
[#46522398071](https://github.com/relgeo/workspace/actions/runs/46522398071)
verified run, jobs, commit, and artifact metadata, then opened evidence
[PR #111](https://github.com/relgeo/workspace/pull/111). Root `verify` passed
and the PR auto-merged. Its record is
[`release-46522335228.json`](./release-46522335228.json). This connector records
validation only; it does not publish packages, and manual npm publication with
2FA remains the release policy. Post-merge ledger-only verification
[#46522634956](https://github.com/relgeo/workspace/actions/runs/46522634956)
ran without triggering another release intake.
- Artifact metadata is a snapshot. It does not preserve the artifact bytes or
  prove that GitHub still retains them.
- Root and Pages workflow artifact retention are set to 90 days and confirmed
  by provider metadata in the two retention proof records above.
- A passing ledger check validates the record format and joins only. It does
  not promote release, deployment, or capability status.

Secrets, access tokens, private keys, and personal data must not be written to
ledger records.
