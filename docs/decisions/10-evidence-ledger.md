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

Target 90-day retention for raw GitHub Actions logs and large build artifacts,
subject to each repository's Actions setting and provider limit. This is not
yet the state across every repository: root workflows still set seven days.
The Pages workflow now sets 90 days, confirmed by a provider artifact expiry
date 90 days after upload. The ledger records each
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

The release record remains the release-specific decision and publication
record. The ledger links that record to the provider runs, consumer PRs, root
syncs, deployment, and smoke evidence; it does not replace the release record.

## Rollout boundary

Start with one completed package release and its consumer/deployment chain,
then add child-to-root sync and root gate records. Preserve the existing
`docs/evidence` reports during migration. Do not block RelGeo work on ledger
availability: repository history, GitHub Actions, PRs, and the documented
manual path remain usable independently.

The initial record contract, a real root-Integration proof, and a Pages
deployment/retention proof are checked in under `docs/evidence/ledger/`. The
local ledger checker is wired into root Integration. Append-only enforcement,
automated provider ingestion, complete cross-stage replay, and the root
retention-setting change remain unimplemented. These records do not promote
any capability status by themselves.
