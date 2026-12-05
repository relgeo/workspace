export function assessCapabilityEvidenceFreshness({
  acceptedRootIsAncestor,
  requiredRoles,
  relatedRevisions,
  currentGraphByRepository,
}) {
  if (acceptedRootIsAncestor === false) {
    return { status: "unaccepted-root", staleRoles: [], unavailableRoles: [] };
  }
  if (acceptedRootIsAncestor !== true) {
    return { status: "unverifiable", staleRoles: [], unavailableRoles: [...requiredRoles] };
  }

  const staleRoles = [];
  const unavailableRoles = [];
  for (const role of requiredRoles) {
    const matches = relatedRevisions.filter((revision) => revision.role === role);
    if (matches.length !== 1) {
      unavailableRoles.push(role);
      continue;
    }

    const evidence = matches[0];
    const currentRevision = currentGraphByRepository.get(evidence.repository);
    if (!currentRevision) {
      unavailableRoles.push(role);
      continue;
    }
    if (evidence.revision !== currentRevision) staleRoles.push(role);
  }

  const status = unavailableRoles.length > 0
    ? "unverifiable"
    : staleRoles.length > 0
      ? "historical"
      : "current";
  return { status, staleRoles, unavailableRoles };
}
