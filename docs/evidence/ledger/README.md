# Workflow evidence ledger

The ledger is the durable index for sanitized workflow proof records. Its
record format is defined by [`schema-v1.json`](./schema-v1.json), and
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

## Current limitations

- Records are checked for shape, deterministic proof ID, duplicate IDs, and
  valid `supersedes` references. Git history is not yet enforced as append-only.
- Provider workflows do not yet ingest records automatically.
- Artifact metadata is a snapshot. It does not preserve the artifact bytes or
  prove that GitHub still retains them.
- Pages artifact retention is now set to 90 days and confirmed by the provider.
  Root workflow artifacts were still set to seven days at the time of the
  accepted Pages deployment; their 90-day update is pending.
- A passing ledger check validates the record format and joins only. It does
  not promote release, deployment, or capability status.

Secrets, access tokens, private keys, and personal data must not be written to
ledger records.
