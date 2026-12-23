/**
 * The required checks as the merge policy reads them
 * (docs/specs/merge-policy.md): each one from the workflow that owns it, by
 * that workflow's file, on the pull request's head commit. A job of the same
 * name in any other workflow is no check, so a name alone proves nothing.
 */
import type { CheckState } from './booth-gate.ts';
import { get, type GitHub } from './merge-gate-github.ts';

/**
 * Each required check and the workflow file whose job of that name it is. A
 * function, so the list is read each time it is asked for.
 */
export const requiredJobs = (): Readonly<Record<string, readonly string[]>> => ({
  'ci.yml': ['check'],
  'booth-ownership.yml': ['ownership'],
  'preview-build.yml': ['build', 'smoke'],
});

/** Whether a workflow ran on `event` for a pull request: a push's or a dispatch's run checks a branch. */
const forAPullRequest = (event: string) =>
  event === 'pull_request' || event === 'pull_request_target';

interface Run {
  id: number;
  event: string;
}
interface Job {
  name: string;
  status: string;
  conclusion: string | null;
}

/** What a job that ran says about the commit; undefined for one that was skipped, which says nothing. */
function stateOf(job: Job | undefined): CheckState | undefined {
  if (!job || job.conclusion === 'skipped') return undefined;
  if (job.status !== 'completed') return 'pending';
  return job.conclusion === 'success' ? 'success' : 'failure';
}

/**
 * Each required check's state on `sha`: from the newest run of its workflow
 * for a pull request, at that run's latest attempt, and from no older run. A
 * job that run skipped or never had is left out, as is a check whose workflow
 * never ran, which the gate reads as not passed yet: a skip inherits no
 * earlier pass.
 */
export async function workflowChecks(
  github: GitHub,
  sha: string,
): Promise<Record<string, CheckState>> {
  const states: Record<string, CheckState> = {};
  for (const [workflow, jobs] of Object.entries(requiredJobs())) {
    const { workflow_runs } = await get<{ workflow_runs: Run[] }>(
      github,
      `actions/workflows/${workflow}/runs?head_sha=${sha}&per_page=100`,
    );
    const newest = workflow_runs
      .filter((run) => forAPullRequest(run.event))
      .sort((a, b) => b.id - a.id)
      .at(0);
    if (!newest) continue;
    const attempt = await get<{ jobs: Job[] }>(
      github,
      `actions/runs/${String(newest.id)}/jobs?filter=latest&per_page=100`,
    );
    for (const name of jobs) {
      const state = stateOf(attempt.jobs.find((job) => job.name === name));
      if (state !== undefined) states[name] = state;
    }
  }
  return states;
}
