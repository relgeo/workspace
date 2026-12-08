# Decision 10 — Evidence ledger storage

**Status:** Default selected for the first implementation
**Date:** 2026-11-30

## Decision

Use the public `relgeo/workspace` repository as the durable home for compact,
machine-readable workflow evidence. Do not add a database, SaaS service, or
SuClos dependency for the first version.

Store one sanitized JSON record per accepted workflow stage under
`docs/evidence/ledger/`. Git history preserves accepted records; a validator
will reject edits to existing proof records. Corrections and newer proof use a
new record with an explicit `supersedes` reference.
Schema versions are also immutable after merge; new record fields require a new
schema version rather than changing the contract beneath existing evidence.

Use 90-day retention for raw GitHub Actions logs and large build artifacts,
subject to each repository's Actions setting and provider limit. Root and
Pages workflows now set 90 days, confirmed by provider artifact expiry dates
90 days after upload. The ledger records each
artifact's repository, run ID, artifact ID/name, digest, and expiry date. It
must clearly show when an artifact's declared provider expiry has passed; a
run URL or digest alone is not represented as a permanent copy. Root
Integration generates a time-stamped retention summary from the immutable
`expiresAt` metadata. On pushes to `main`, it also uses a short-lived
GitHub App token with Actions read permission, scoped to the root workspace
and Pages repositories, to compare ledger references with artifact-list
metadata. Pull request reports remain metadata-only. Provider query failures
are reported as unavailable and do not fail Integration. Statuses distinguish
listed artifacts, items absent before or after declared expiry, and digest or
expiry mismatches. This list-metadata check does not prove artifact bytes can
be downloaded, and missing metadata does not establish why an artifact is no
longer listed. Expiry of a raw artifact does not rewrite or invalidate its
immutable ledger record, but it limits claims that depend on retrieving the
artifact bytes.

## Record contract

Every ledger entry must include:

- a deterministic `proofId` derived from repository, workflow, run ID, head
  revision, and evidence scope;
- a `correlationId` joining child CI, root sync PR, root Integration, package
  refresh, Pages deployment, and public smoke where those stages apply;
- source repository, workflow path, run ID/URL, event, branch, head SHA, and
  conclusion;
- accepted root revision and relevant child revisions or package versions;
- evidence scope and class (`canonical-ci`, `public`, `deployment`,
  `manual-owner`, `unavailable`, or `deferred`);
- artifact names/IDs/digests/expiry when an artifact exists;
- `supersedes` or `null`, plus a claim limit describing what the proof does not
  establish.

Records may contain public repository URLs and sanitized verification
summaries. They must never contain credentials, private keys, tokens, OTPs,
personal data, or raw environment dumps.

The ledger checker rejects known credential-like text formats, including
private-key headers, common GitHub/npm/Slack/GitLab tokens, AWS key IDs, Google
API keys, bearer tokens, credential-bearing URLs, and sensitive query values.
This is a defense-in-depth pattern scan, not a general secret detector; record
producers must continue to redact data before writing evidence, and reviewers
must reject sensitive values even when they do not match a known pattern.

## Ingestion and review

1. A workflow first verifies exact repository, workflow, branch, SHA, and
   conclusion as it does today.
2. The workflow produces a compact evidence candidate and computes its proof
   digest.
3. A GitHub App writes the candidate to an evidence branch and opens a root PR.
4. Root Integration checks schema, unique proof ID, revision linkage, artifact
   digest shape, and `supersedes` validity before the PR can merge.
5. The ledger entry becomes current only after the corresponding gate or
   deployment actually succeeds. A created PR, queued run, or uploaded artifact
   alone is not a completion claim.

The Root Integration connector is provider-verified for successful Root
Integration `push` runs on `main`. Run
[#46399307619](https://github.com/relgeo/workspace/actions/runs/46399307619)
triggered ingestion run
[#46400222540](https://github.com/relgeo/workspace/actions/runs/46400222540),
which opened [PR #40](https://github.com/relgeo/workspace/pull/40). The record
passed all required root checks and auto-merged. The workflow skips accepted
commits that add or modify ledger JSON, preventing a self-triggering loop; the
post-merge guard is provider-verified by Integration run
[#46406065262](https://github.com/relgeo/workspace/actions/runs/46406065262)
and ingestion run
[#46407242381](https://github.com/relgeo/workspace/actions/runs/46407242381),
which skipped writer/PR steps and created no duplicate PR. The first guard
attempt opened duplicate PR #41 because it did not recognize merge commits;
that PR was closed before merge, and the first-parent comparison fixes it. This
is a bounded first stage, not complete provider ingestion or cross-stage replay.

Pages deployment ingestion is also provider-verified. Deployment
[#46416703071](https://github.com/relgeo/relgeo.github.io/actions/runs/46416703071)
sent notifier [#46416850598](https://github.com/relgeo/relgeo.github.io/actions/runs/46416850598);
root ingestion [#46416893563](https://github.com/relgeo/workspace/actions/runs/46416893563)
verified the provider run/artifact and opened Pages evidence [PR #50](https://github.com/relgeo/workspace/pull/50),
which auto-merged after required checks. Its record is
[`pages-deployment-46416703071.json`](../evidence/ledger/pages-deployment-46416703071.json).
The Pages refresh guard is provider-verified by the post-merge Refresh Pages
job [#141846782569](https://github.com/relgeo/workspace/actions/runs/46417915626/job/141846782569):
the ledger-only merge skipped App-token creation and Pages dispatch. Deployment
[#46417754616](https://github.com/relgeo/relgeo.github.io/actions/runs/46417754616)
had already been dispatched before PR #49 merged; ingestion
[#46417955718](https://github.com/relgeo/workspace/actions/runs/46417955718)
created separate evidence PR #51, which auto-merged after required checks. Its
post-merge Refresh Pages job
[#141850936207](https://github.com/relgeo/workspace/actions/runs/46419203858/job/141850936207)
again skipped App-token creation and Pages dispatch for the ledger-only change.
Broader child CI event coverage, artifact-expiry revalidation, and complete
cross-stage replay remain open. Release validation ingestion is provider-verified
for release `0.5.2`: run [#46522335228](https://github.com/relgeo/workspace/actions/runs/46522335228)
triggered intake [#46522398071](https://github.com/relgeo/workspace/actions/runs/46522398071)
and auto-merged evidence [PR #111](https://github.com/relgeo/workspace/pull/111).
The connector proves record and registry validation only; it does not publish
packages.

The child CI connector is implemented in
`.github/workflows/ingest-child-ci-evidence.yml` and reuses existing child
dispatches; no child can write a ledger branch directly. Root revalidates the
canonical allowlisted run, records its exact attempt and provider-reported job
outcomes, and captures artifact digest/expiry metadata when artifacts exist.
Schema v3 records explicitly limit the claim to child CI and the root revision
observed during intake. The first provider replay is proven with Playground run
[#46377389628](https://github.com/relgeo/playground/actions/runs/46377389628),
root intake [#46429766334](https://github.com/relgeo/workspace/actions/runs/46429766334),
and merged evidence [PR #56](https://github.com/relgeo/workspace/pull/56).
Playground proves exact-run replay, while `spec` now proves a natural
workflow-only child event through notifier and root intake: CI
[#46438892210](https://github.com/relgeo/spec/actions/runs/46438892210), notifier
[#46438951797](https://github.com/relgeo/spec/actions/runs/46438951797), intake
[#46439000043](https://github.com/relgeo/workspace/actions/runs/46439000043), and
merged ledger [PR #60](https://github.com/relgeo/workspace/pull/60). The owner
merged the append-only record while macOS had no runner assigned; other root
checks passed. Natural events from normative `spec` edits and the other children,
plus standardized toolchain evidence, remain incomplete. Release validation
ingestion for completed release 0.5.2 is provider-verified above.

The release record remains the release-specific decision and publication
record. The ledger links that record to the provider runs, consumer PRs, root
syncs, deployment, and smoke evidence; it does not replace the release record.

## Rollout boundary

Start with one completed package release and its consumer/deployment chain,
then add child-to-root sync and root gate records. Preserve the existing
`docs/evidence` reports during migration. Do not block RelGeo work on ledger
availability: repository history, GitHub Actions, PRs, and the documented
manual path remain usable independently.

Changes to records under `docs/decisions/` use the Root Integration planning
scope: static contract validation remains active, while product/platform gates
and Pages dispatch are skipped.

The initial record contract, root-Integration and Pages deployment proofs, and
root/Pages deployment-retention proofs are checked in under
`docs/evidence/ledger/`. Root Integration validates records and rejects
edits/deletions of existing ledger JSON files. Root Integration, Pages
deployment, and completed-release validation ingestion are provider-verified.
Broader natural child CI coverage and complete cross-stage replay remain
unimplemented. These records do not promote any capability status by themselves.

Root skips the Pages refresh when an accepted commit changes only ledger JSON.
The evidence record itself does not change the rendered site, and this guard
prevents evidence PRs from creating a self-triggering deployment/evidence loop.
