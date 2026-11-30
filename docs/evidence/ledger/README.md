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

## Current limitations

- Records are checked for shape, deterministic proof ID, duplicate IDs, and
  valid `supersedes` references. Git history is not yet enforced as append-only.
- Provider workflows do not yet ingest records automatically.
- Artifact metadata is a snapshot. It does not preserve the artifact bytes or
  prove that GitHub still retains them.
- Retention observed during the 2026-11-30 rollout: seven days for the root
  Integration artifact and one day for the Pages artifact. The 90-day target
  in [Decision 10](../../decisions/10-evidence-ledger.md) is not applied yet.
- A passing ledger check validates the record format and joins only. It does
  not promote release, deployment, or capability status.

Secrets, access tokens, private keys, and personal data must not be written to
ledger records.
