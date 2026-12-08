#!/usr/bin/env node

import assert from "node:assert/strict";
import { selectConsumerRefreshRecord } from "./consumer-refresh-record-selection.mjs";

const item = (file, status, recordedAt) => ({ file, record: { status, recordedAt } });
const completed = item("docs/releases/0.5.4.json", "completed", "2026-12-01T00:00:00Z");
const plannedOld = item("docs/releases/0.5.5.json", "planned", "2026-12-02T00:00:00Z");
const plannedNew = item("docs/releases/0.5.6.json", "planned", "2026-12-03T00:00:00Z");

assert.equal(selectConsumerRefreshRecord([completed, plannedOld, plannedNew]), plannedNew,
  "scheduled refreshes must retry the newest planned release before completed records");
assert.equal(selectConsumerRefreshRecord([completed, item("docs/releases/0.5.3.json", "completed", "2026-11-30T00:00:00Z")]), completed,
  "without a planned release, the newest completed record remains the default");
assert.equal(selectConsumerRefreshRecord([completed], { plannedOnly: true }), null,
  "scheduled retries must stop cleanly when no planned release remains");
assert.equal(selectConsumerRefreshRecord([item("docs/releases/0.6.0.json", "partial", "2026-12-04T00:00:00Z")]).record.status, "partial",
  "when no planned/completed record exists, preserve the deterministic fallback");
assert.equal(selectConsumerRefreshRecord([]), null);

console.log("Consumer refresh record selection passed: newest planned, completed fallback, partial fallback, and empty input.");
