export function findSupersedesCycles(records) {
  const byProofId = new Map(records.map((record) => [record.proofId, record]));
  const state = new Map();
  const stack = [];
  const cycles = [];
  const reported = new Set();

  function visit(record) {
    const currentState = state.get(record.proofId) ?? 0;
    if (currentState === 2) return;
    if (currentState === 1) {
      const start = stack.indexOf(record.proofId);
      const cycle = [...stack.slice(start), record.proofId];
      const members = cycle.slice(0, -1).sort().join("|");
      if (!reported.has(members)) {
        reported.add(members);
        cycles.push(cycle);
      }
      return;
    }

    state.set(record.proofId, 1);
    stack.push(record.proofId);
    const predecessor = byProofId.get(record.supersedes);
    if (predecessor) visit(predecessor);
    stack.pop();
    state.set(record.proofId, 2);
  }

  for (const record of records) visit(record);
  return cycles;
}
