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

[`root-retention-90d.json`](./root-retention-90d.json) records the first
post-merge root Integration with the updated workflow retention. Provider
metadata showed all five root artifacts expiring at `2027-02-28T09:18:41Z`.

Successful Root Integration `push` runs on `main` are configured to be ingested by
`.github/workflows/ingest-root-integration-evidence.yml`. The workflow fetches
the completed run and artifact metadata from GitHub, writes one deterministic
record per run, and opens an append-only PR. GitHub auto-merges the record only
after required root checks pass. Provider verification of the first automated
record is pending. Runs that accept a ledger JSON change are skipped to prevent
a recursive ingestion loop. This first provider connector covers
root Integration only; child CI, Pages deployment/public smoke, and cross-stage
replay are still separate work.

## Current limitations

- Root Integration checks record shape, deterministic proof IDs, duplicate IDs,
  valid `supersedes` references, and rejects modification or deletion of
  existing ledger JSON records.
- Automated ingestion currently covers successful Root Integration push runs
  on `main`; it does not yet cover child CI, Pages deployment/public smoke, or
  release stages.
- Artifact metadata is a snapshot. It does not preserve the artifact bytes or
  prove that GitHub still retains them.
- Root and Pages workflow artifact retention are set to 90 days and confirmed
  by provider metadata in the two retention proof records above.
- A passing ledger check validates the record format and joins only. It does
  not promote release, deployment, or capability status.

Secrets, access tokens, private keys, and personal data must not be written to
ledger records.
