// Historical evidence is anchored to its own root revision. Current checkout
// consistency is assessed independently against the current root graph.
export function assessFlutterRebaselineRevisions({
  recorded, historicalGitlinks, currentGitlinks, baselineGitlinks,
  flutterCheckout, specCheckout, specSnapshot,
}) {
  const recordedFlutter = recorded.flutterRootGitlink ?? recorded.flutter;
  const problems = [];
  if (!historicalGitlinks.flutter || historicalGitlinks.flutter !== recordedFlutter) {
    problems.push('historical Flutter gitlink differs from recorded evidence');
  }
  if (!historicalGitlinks.spec || historicalGitlinks.spec !== recorded.spec) {
    problems.push('historical spec gitlink differs from recorded evidence');
  }
  if (!currentGitlinks.flutter || currentGitlinks.flutter !== baselineGitlinks.flutter) {
    problems.push('current Flutter gitlink differs from baseline');
  }
  if (flutterCheckout !== currentGitlinks.flutter) {
    problems.push('current Flutter checkout differs from root gitlink');
  }
  if (!currentGitlinks.spec || currentGitlinks.spec !== baselineGitlinks.spec) {
    problems.push('current spec gitlink differs from baseline');
  }
  if (specCheckout !== currentGitlinks.spec || specSnapshot !== currentGitlinks.spec) {
    problems.push('current spec checkout or Flutter snapshot differs from root gitlink');
  }
  return problems;
}
