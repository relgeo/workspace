# Workflow evidence ledger

The ledger is the durable index for sanitized workflow proof records. Its
record formats are defined by [`schema-v1.json`](./schema-v1.json) and
[`schema-v2.json`](./schema-v2.json). Existing schema versions are preserved;
new record fields require a new version.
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

[`root-retention-90d.json`](./root-retention-90d.json) records the first
post-merge root Integration with the updated workflow retention. Provider
metadata showed all five root artifacts expiring at `2027-02-28T09:18:41Z`.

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
opening. This
first provider connector covers root Integration only; Pages deployment
ingestion has implementation in progress and still requires provider proof.
Child CI ingestion and cross-stage replay remain separate work.

## Current limitations

- Root Integration checks record shape, deterministic proof IDs, duplicate IDs,
  valid `supersedes` references, and rejects modification or deletion of
  existing ledger JSON records.
- Automated ingestion is provider-verified for successful Root Integration
  push runs on `main`. Pages deployment/public smoke ingestion is implemented
  in the current rollout but is not provider-verified yet; child CI and release
  stage ingestion are still open.
- Artifact metadata is a snapshot. It does not preserve the artifact bytes or
  prove that GitHub still retains them.
- Root and Pages workflow artifact retention are set to 90 days and confirmed
  by provider metadata in the two retention proof records above.
- A passing ledger check validates the record format and joins only. It does
  not promote release, deployment, or capability status.

Secrets, access tokens, private keys, and personal data must not be written to
ledger records.
