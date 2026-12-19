import test from 'node:test';
import assert from 'node:assert/strict';
import { assessFlutterRebaselineRevisions } from './flutter-rebaseline-revisions.mjs';

const revisions = {
  recorded: { flutterRootGitlink: 'old-flutter', spec: 'old-spec' },
  historicalGitlinks: { flutter: 'old-flutter', spec: 'old-spec' },
  currentGitlinks: { flutter: 'new-flutter', spec: 'new-spec' },
  baselineGitlinks: { flutter: 'new-flutter', spec: 'new-spec' },
  flutterCheckout: 'new-flutter',
  specCheckout: 'new-spec',
  specSnapshot: 'new-spec',
};

test('historical evidence may differ from the current accepted graph', () => {
  assert.deepEqual(assessFlutterRebaselineRevisions(revisions), []);
});

for (const [name, changes, expected] of [
  ['historical Flutter', { historicalGitlinks: { flutter: 'wrong', spec: 'old-spec' } }, 'historical Flutter'],
  ['historical spec', { historicalGitlinks: { flutter: 'old-flutter', spec: 'wrong' } }, 'historical spec'],
  ['Flutter baseline', { baselineGitlinks: { flutter: 'wrong', spec: 'new-spec' } }, 'current Flutter gitlink'],
  ['Flutter checkout', { flutterCheckout: 'wrong' }, 'current Flutter checkout'],
  ['spec baseline', { baselineGitlinks: { flutter: 'new-flutter', spec: 'wrong' } }, 'current spec gitlink'],
  ['spec checkout', { specCheckout: 'wrong' }, 'current spec checkout'],
  ['spec snapshot', { specSnapshot: 'wrong' }, 'current spec checkout'],
]) {
  test(`rejects ${name} drift`, () => {
    assert.ok(assessFlutterRebaselineRevisions({ ...revisions, ...changes })
      .some((problem) => problem.startsWith(expected)));
  });
}
