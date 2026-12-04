export function classifyArtifact({ artifact, asOfMilliseconds, providerAudit }) {
  const expiresAtMilliseconds = Date.parse(artifact.expiresAt);
  const declaredStatus = expiresAtMilliseconds <= asOfMilliseconds
    ? "past-declared-expiry"
    : "within-declared-retention";

  if (!providerAudit || providerAudit.status === "not-queried") {
    return { declaredStatus, providerStatus: "not-queried" };
  }
  if (providerAudit.status !== "available") {
    return { declaredStatus, providerStatus: "query-unavailable" };
  }

  const providerArtifact = providerAudit.artifacts.get(String(artifact.artifactId));
  if (!providerArtifact) {
    return {
      declaredStatus,
      providerStatus: declaredStatus === "past-declared-expiry"
        ? "not-listed-after-declared-expiry"
        : "not-found-before-declared-expiry",
    };
  }

  const providerExpiry = Date.parse(providerArtifact.expires_at ?? "");
  const providerExpired = providerArtifact.expired === true ||
    (Number.isFinite(providerExpiry) && providerExpiry <= asOfMilliseconds);
  return {
    declaredStatus,
    providerStatus: providerExpired ? "listed-expired" : "listed-active",
    providerDigestMatches: !artifact.digest || !providerArtifact.digest || artifact.digest === providerArtifact.digest,
    providerExpiryMatches: Number.isFinite(providerExpiry) &&
      new Date(providerExpiry).toISOString() === artifact.expiresAt,
  };
}

export function countProviderStatuses(records) {
  const counts = {
    notQueried: 0,
    queryUnavailable: 0,
    listedActive: 0,
    listedExpired: 0,
    notFoundBeforeDeclaredExpiry: 0,
    notListedAfterDeclaredExpiry: 0,
    digestMismatch: 0,
    expiryMismatch: 0,
  };
  const keys = {
    "not-queried": "notQueried",
    "query-unavailable": "queryUnavailable",
    "listed-active": "listedActive",
    "listed-expired": "listedExpired",
    "not-found-before-declared-expiry": "notFoundBeforeDeclaredExpiry",
    "not-listed-after-declared-expiry": "notListedAfterDeclaredExpiry",
  };
  for (const record of records) {
    for (const artifact of record.artifacts) {
      counts[keys[artifact.providerStatus]] += 1;
      if (artifact.providerDigestMatches === false) counts.digestMismatch += 1;
      if (artifact.providerExpiryMatches === false) counts.expiryMismatch += 1;
    }
  }
  return counts;
}
