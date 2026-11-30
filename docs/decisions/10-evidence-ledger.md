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
must clearly mark evidence as expired when GitHub no longer retains the raw
artifact; a run URL or digest alone is not represented as a permanent copy.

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

The first provider connector is provider-verified for successful Root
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

The release record remains the release-specific decision and publication
record. The ledger links that record to the provider runs, consumer PRs, root
syncs, deployment, and smoke evidence; it does not replace the release record.

## Rollout boundary

Start with one completed package release and its consumer/deployment chain,
then add child-to-root sync and root gate records. Preserve the existing
`docs/evidence` reports during migration. Do not block RelGeo work on ledger
availability: repository history, GitHub Actions, PRs, and the documented
manual path remain usable independently.

The initial record contract, root-Integration proof, and root/Pages
deployment-retention proofs are checked in under `docs/evidence/ledger/`. Root
Integration validates records and rejects edits/deletions of existing ledger
JSON files. Root Integration ingestion is provider-verified. Pages deployment
evidence ingestion is being added as the next connector and remains unverified
until its provider run and auto-merged record are observed. Child CI ingestion
and complete cross-stage replay remain unimplemented. These records do not
promote any capability status by themselves.

Root skips the Pages refresh when an accepted commit changes only ledger JSON.
The evidence record itself does not change the rendered site, and this guard
prevents evidence PRs from creating a self-triggering deployment/evidence loop.
