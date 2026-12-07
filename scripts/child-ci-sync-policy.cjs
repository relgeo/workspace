'use strict';

const SPECS = Object.freeze({
  spec: Object.freeze({ repository: 'spec', path: 'spec', workflow: '.github/workflows/child-ci.yml' }),
  geometry: Object.freeze({ repository: 'geometry', path: 'geometry', workflow: '.github/workflows/child-ci.yml' }),
  core: Object.freeze({ repository: 'core', path: 'core', workflow: '.github/workflows/child-ci.yml' }),
  'renderer-svg': Object.freeze({ repository: 'renderer-svg', path: 'renderer-svg', workflow: '.github/workflows/child-ci.yml' }),
  'language-service': Object.freeze({ repository: 'language-service', path: 'language-service', workflow: '.github/workflows/child-ci.yml' }),
  'remark-relgeo': Object.freeze({ repository: 'remark-relgeo', path: 'remark-relgeo', workflow: '.github/workflows/child-ci.yml' }),
  'remark-relgeo-hl': Object.freeze({ repository: 'remark-relgeo-hl', path: 'remark-relgeo-hl', workflow: '.github/workflows/child-ci.yml' }),
  cli: Object.freeze({ repository: 'cli', path: 'cli', workflow: '.github/workflows/child-ci.yml' }),
  flutter: Object.freeze({ repository: 'flutter', path: 'flutter', workflow: '.github/workflows/flutter-ci.yml' }),
  playground: Object.freeze({ repository: 'playground', path: 'playground', workflow: '.github/workflows/playground-ci.yml' }),
  mcp: Object.freeze({ repository: 'mcp', path: 'mcp', workflow: '.github/workflows/mcp-ci.yml' }),
  'relgeo.github.io': Object.freeze({ repository: 'relgeo.github.io', path: 'relgeo.github.io', workflow: '.github/workflows/pages.yml' }),
});

function isTransientGitHubApiError(error) {
  const status = Number(error?.status ?? error?.response?.status);
  if ([408, 500, 502, 503, 504].includes(status)) return true;

  const code = String(error?.code ?? error?.cause?.code ?? '').toUpperCase();
  return [
    'ECONNABORTED',
    'ECONNRESET',
    'EAI_AGAIN',
    'ETIMEDOUT',
    'UND_ERR_CONNECT_TIMEOUT',
    'UND_ERR_SOCKET',
  ].includes(code);
}

async function retryTransientGitHubRequest(request, { sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms)), onRetry = () => {} } = {}) {
  if (typeof request !== 'function') throw new TypeError('request must be a function');

  const maxAttempts = 2;
  const backoffMs = 10_000;
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      return await request();
    } catch (error) {
      if (attempt === maxAttempts || !isTransientGitHubApiError(error)) throw error;
      onRetry({ attempt, backoffMs });
      await sleep(backoffMs);
    }
  }

  throw new Error('GitHub API retry loop ended unexpectedly');
}

function validateDispatchMetadata(input) {
  const legacyFlutter = input.eventType === 'flutter_ci_succeeded';
  const submodule = String(input.payloadSubmodule || input.inputSubmodule || (legacyFlutter ? 'flutter' : '')).trim().toLowerCase();
  const spec = SPECS[submodule];
  if (!spec) return { ok: false, errors: [`Unsupported submodule: ${submodule || '<empty>'}`] };

  const sha = String(input.payloadSha || input.inputSha || '').trim().toLowerCase();
  const runId = String(input.payloadRunId || input.inputRunId || '').trim();
  const payloadRepository = String(input.payloadRepository || '').trim();
  const payloadPath = String(input.payloadPath || '').trim();
  const payloadWorkflow = String(input.payloadWorkflow || '').trim();
  const payloadBranch = String(input.payloadBranch || '').trim();
  const errors = [];

  if (!/^[0-9a-f]{40}$/.test(sha)) errors.push(`Invalid ${submodule} SHA: ${sha || '<empty>'}`);
  if (!/^\d+$/.test(runId)) errors.push(`Invalid ${submodule} run ID: ${runId || '<empty>'}`);
  if (payloadRepository && payloadRepository !== `relgeo/${spec.repository}`) {
    errors.push(`Payload repository ${payloadRepository} does not match relgeo/${spec.repository}`);
  }
  if (payloadPath && payloadPath !== spec.path) errors.push(`Payload path ${payloadPath} does not match ${spec.path}`);
  const legacyWorkflowName = legacyFlutter && payloadWorkflow === 'Flutter CI';
  if (payloadWorkflow && payloadWorkflow !== spec.workflow && !legacyWorkflowName) {
    errors.push(`Payload workflow ${payloadWorkflow} does not match ${spec.workflow}`);
  }
  if (payloadBranch && payloadBranch !== 'main' && payloadBranch !== 'refs/heads/main') {
    errors.push(`Payload branch ${payloadBranch} is not refs/heads/main`);
  }

  return errors.length > 0
    ? { ok: false, errors }
    : {
        ok: true,
        submodule,
        repository: spec.repository,
        path: spec.path,
        workflow: spec.workflow,
        sha,
        runId,
        syncBranch: `automation/submodule-ci-${submodule}-${sha}`,
      };
}

function validateWorkflowRun({ run, expectedSha, expectedWorkflow, sourceRepository }) {
  const failures = [];
  if (run?.head_sha !== expectedSha) failures.push(`head SHA ${run?.head_sha || '<empty>'} does not match ${expectedSha}`);
  if (run?.status !== 'completed') failures.push(`status is ${run?.status || '<empty>'}`);
  if (run?.conclusion !== 'success') failures.push(`conclusion is ${run?.conclusion || run?.status || '<empty>'}`);
  if (run?.event !== 'push' || run?.head_branch !== 'main') failures.push(`run source is ${run?.event || '<empty>'}/${run?.head_branch || '<empty>'}, expected push/main`);
  const actualWorkflowPath = String(run?.path || '').split('@', 1)[0];
  if (actualWorkflowPath !== expectedWorkflow) failures.push(`workflow path is ${run?.path || '<empty>'}, expected ${expectedWorkflow}`);
  if (run?.head_repository?.full_name !== `relgeo/${sourceRepository}`) {
    failures.push(`run repository is ${run?.head_repository?.full_name || '<empty>'}`);
  }
  return failures.length > 0 ? { ok: false, failures } : { ok: true };
}

function validateSynchronizationCandidate({ currentSha, requestedSha, fetchedSha, checkoutSha, gitlinkSha, childDirty = false, rootDirty = false }) {
  const failures = [];
  if (currentSha === requestedSha) return { ok: true, changed: false, failures };
  if (fetchedSha !== requestedSha) failures.push(`FETCH_HEAD ${fetchedSha || '<empty>'} does not match requested SHA ${requestedSha}`);
  if (checkoutSha !== requestedSha) failures.push(`checkout ${checkoutSha || '<empty>'} does not match requested SHA ${requestedSha}`);
  if (gitlinkSha && gitlinkSha !== requestedSha) failures.push(`gitlink ${gitlinkSha} does not match requested SHA ${requestedSha}`);
  if (childDirty) failures.push('child checkout is dirty');
  if (rootDirty) failures.push('root checkout is dirty');
  return failures.length > 0 ? { ok: false, changed: false, failures } : { ok: true, changed: true, failures };
}

function validateProvenance({ sourceSha, baselineChildRevision, gitlinkRevision, runConclusion, rootRevision, baselineRootRevision }) {
  const failures = [];
  if (runConclusion !== 'success') failures.push(`provenance conclusion is ${runConclusion || '<empty>'}`);
  if (baselineChildRevision !== sourceSha) failures.push(`baseline child revision ${baselineChildRevision || '<empty>'} does not match ${sourceSha}`);
  if (gitlinkRevision !== sourceSha) failures.push(`gitlink revision ${gitlinkRevision || '<empty>'} does not match ${sourceSha}`);
  if (!rootRevision || baselineRootRevision !== rootRevision) failures.push('baseline root revision does not match the checked-out root revision');
  return failures.length > 0 ? { ok: false, failures } : { ok: true };
}

function parseSynchronizationPullRequestBranch(branch) {
  const value = String(branch || '');
  for (const [submodule, spec] of Object.entries(SPECS)) {
    const prefix = `automation/submodule-ci-${submodule}-`;
    if (!value.startsWith(prefix)) continue;
    const candidateSha = value.slice(prefix.length).toLowerCase();
    if (!/^[0-9a-f]{40}$/.test(candidateSha)) return null;
    return { submodule, repository: spec.repository, path: spec.path, candidateSha };
  }
  return null;
}

function isManagedSynchronizationPullRequest({ pullRequest, sync, changedPaths }) {
  if (!pullRequest || !sync || !Array.isArray(changedPaths)) return false;
  if (pullRequest.user?.type !== 'Bot') return false;
  if (pullRequest.base?.ref !== 'main' || pullRequest.head?.repo?.full_name !== 'relgeo/workspace') return false;
  if (pullRequest.title !== `chore: sync validated ${sync.submodule} ${sync.candidateSha}`) return false;

  const allowedPaths = new Set([
    sync.path,
    'docs/compatibility-matrix.json',
    'docs/integration-baseline.json',
  ]);
  if (sync.submodule === 'flutter') allowedPaths.add('spec');
  return changedPaths.includes(sync.path) && changedPaths.every((file) => allowedPaths.has(file));
}

function isAcceptedSynchronizationCandidate({ status, aheadBy, baseSha, headSha, acceptedSha, candidateSha }) {
  return (status === 'behind' || status === 'identical') &&
    Number(aheadBy) === 0 &&
    String(baseSha || '').toLowerCase() === String(acceptedSha || '').toLowerCase() &&
    String(headSha || '').toLowerCase() === String(candidateSha || '').toLowerCase();
}

module.exports = {
  SPECS,
  retryTransientGitHubRequest,
  validateDispatchMetadata,
  validateWorkflowRun,
  validateSynchronizationCandidate,
  validateProvenance,
  parseSynchronizationPullRequestBranch,
  isManagedSynchronizationPullRequest,
  isAcceptedSynchronizationCandidate,
};
