export function selectConsumerRefreshRecord(records, { plannedOnly = false } = {}) {
  const byRecordedAt = (left, right) =>
    left.record.recordedAt.localeCompare(right.record.recordedAt) || left.file.localeCompare(right.file);
  const planned = records
    .filter(({ record }) => record.status === "planned")
    .sort(byRecordedAt);
  if (planned.length > 0) return planned.at(-1);
  if (plannedOnly) return null;

  const completed = records
    .filter(({ record }) => record.status === "completed")
    .sort(byRecordedAt);
  if (completed.length > 0) return completed.at(-1);

  return [...records].sort((left, right) => left.file.localeCompare(right.file)).at(-1) ?? null;
}
