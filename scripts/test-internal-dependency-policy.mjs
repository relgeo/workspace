import assert from "node:assert/strict";
import { isCompatibleInternalMinimum } from "./lib/internal-dependency-policy.mjs";

assert.equal(isCompatibleInternalMinimum("^0.5.3", "0.5", "0.5.3"), true);
assert.equal(isCompatibleInternalMinimum("^0.5.2", "0.5", "0.5.3"), true);
assert.equal(isCompatibleInternalMinimum("^0.5.4", "0.5", "0.5.3"), false);
assert.equal(isCompatibleInternalMinimum("^0.6.0", "0.5", "0.5.3"), false);
assert.equal(isCompatibleInternalMinimum("*", "0.5", "0.5.3"), false);
assert.equal(isCompatibleInternalMinimum("^0.5.3", "0.5", "0.6.0"), false);
console.log("Internal dependency policy tests passed.");
