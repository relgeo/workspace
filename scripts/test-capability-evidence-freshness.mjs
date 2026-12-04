import assert from "node:assert/strict";
import { assessCapabilityEvidenceFreshness } from "./capability-evidence-freshness.mjs";

const requiredRoles = ["website-source", "embedded-playground"];
const relatedRevisions = [
  { role: "website-source", repository: "relgeo/relgeo.github.io", revision: "a".repeat(40) },
  { role: "embedded-playground", repository: "relgeo/playground", revision: "b".repeat(40) },
];
const currentGraphByRepository = new Map([
  ["relgeo/relgeo.github.io", "a".repeat(40)],
  ["relgeo/playground", "b".repeat(40)],
]);

assert.deepEqual(assessCapabilityEvidenceFreshness({
  acceptedRootIsAncestor: true,
  requiredRoles,
  relatedRevisions,
  currentGraphByRepository,
}), { status: "current", staleRoles: [], unavailableRoles: [] });

assert.deepEqual(assessCapabilityEvidenceFreshness({
  acceptedRootIsAncestor: true,
  requiredRoles,
  relatedRevisions,
  currentGraphByRepository: new Map([
    ["relgeo/relgeo.github.io", "c".repeat(40)],
    ["relgeo/playground", "b".repeat(40)],
  ]),
}), { status: "historical", staleRoles: ["website-source"], unavailableRoles: [] });

assert.deepEqual(assessCapabilityEvidenceFreshness({
  acceptedRootIsAncestor: false,
  requiredRoles,
  relatedRevisions,
  currentGraphByRepository,
}), { status: "unaccepted-root", staleRoles: [], unavailableRoles: [] });

assert.deepEqual(assessCapabilityEvidenceFreshness({
  acceptedRootIsAncestor: true,
  requiredRoles,
  relatedRevisions: relatedRevisions.slice(0, 1),
  currentGraphByRepository,
}), { status: "unverifiable", staleRoles: [], unavailableRoles: ["embedded-playground"] });

console.log("Capability evidence freshness: 4 cases passed.");
