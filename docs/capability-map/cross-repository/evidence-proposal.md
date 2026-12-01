# Capability Evidence Proposal

This is the first bounded proposal path for Plan 15 Phase 5. It connects
validated workflow evidence to an explicit capability acceptance criterion and
produces a reviewable JSON candidate. It does not edit a capability matrix or
change any capability status.

## Current binding

[`evidence-bindings.json`](./evidence-bindings.json) currently binds
`ORCH-EVID-004` to the Pages deployment evidence contract. A matching record
must identify the Pages workflow and repository, successful provider run,
accepted root revision, exact website/Playground/spec revisions, public smoke,
deployment URL, and an artifact digest produced by the same repository and run.
The generator selects only the newest matching record. Earlier evidence stays
in the ledger and is not rewritten or removed.

The binding also records its owner and acceptance criterion. Missing or duplicate
proof IDs, duplicate capability IDs, invalid revisions, missing owners, and
unsupported selection policies stop proposal generation.

## Generate and inspect

```sh
pnpm run capability:evidence:proposal
pnpm run capability:evidence:proposal:check
```

The first command writes
[`cross-repository-evidence-proposal.json`](../proposals/cross-repository-evidence-proposal.json).
The second checks that the committed proposal is reproducible from the current
bindings and evidence ledger. A generated row says `currentStatusChange: none`
and `attach-evidence-reference-for-maintainer-review`; a maintainer must still
decide whether the evidence closes the complete capability boundary.

The [`propose-capability-evidence.yml`](../../../.github/workflows/propose-capability-evidence.yml)
workflow refreshes the candidate when a ledger record or binding changes on
`main` and opens or updates one stable review PR. This path is provider-tested:
Pages run #46713868976 produced evidence PR #168 and proposal PR #169; a later
Pages record from run #46719620990, ingested through PR #172, updated that same
proposal PR. Its planning-scope Integration #46720151623 passed, including the
generated-proposal reproducibility check. A second Pages record from run
#46728799214, ingested through PR #179, refreshed the same proposal PR; its
reproducibility check passed in Integration #46729470707. The owner merged PR
#169 as evidence-only, without changing capability status.

The approved evidence-only auto-merge policy is now implemented and provider-tested.
Pages run #46745724259 produced evidence PR #184 and refreshed proposal PR #185.
Proposal workflow run #46746241250 classified the source change as ledger-only
and enabled GitHub auto-merge because the proposal PR changed only this JSON file
and retained `currentStatusChange: none`. Required `verify` passed in Integration
#46746306688, after which the automation App merged PR #185. This proves the
bounded path end to end; it does not promote capability status.

The policy auto-merges only when the main push contains additions to
evidence-ledger JSON files alone, the generated PR changes only this proposal
JSON, every proposal says `currentStatusChange: none`, and GitHub's required
checks pass. Manual dispatches, binding/policy changes, extra PR files, or
status-promotion proposals remain for maintainer review.

## Current limits

- The binding set is intentionally small and currently covers one capability.
- Current matrix status, dependency closure, evidence expiry/freshness, stale
  accepted graphs, and any status promotion are not inferred. These need
  explicit validators and maintainer review before the workflow can claim that
  a capability is complete.
- Auto-merge for narrowly scoped evidence-only updates is provider-tested. It
  must not be enabled for binding or policy changes.
- A passing proposal check proves reproducibility of this candidate file, not
  that the linked capability should be promoted.
