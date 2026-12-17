import { describe, expect, it } from 'vitest';
import { scriptedGitHub, type Routes } from './merge-gate-fake-github.ts';
import { REQUIRED_JOBS, workflowChecks } from './merge-policy-checks.ts';

const SHA = 'a'.repeat(40);
const runs = (workflow: string) => `GET actions/workflows/${workflow}/runs?head_sha=${SHA}`;
const jobs = (run: number) => `GET actions/runs/${String(run)}/jobs?filter=latest`;
const run = (id: number, event = 'pull_request') => ({ id, event });
const job = (name: string, conclusion: string | null = 'success', status = 'completed') => ({
  name,
  status,
  conclusion,
});
/** A GitHub where every required workflow ran once for the pull request and passed. */
const passing = (): Routes => ({
  [runs('ci.yml')]: { workflow_runs: [run(1)] },
  [jobs(1)]: { jobs: [job('shell'), job('check'), job('smoke-main', 'skipped')] },
  [runs('booth-ownership.yml')]: { workflow_runs: [run(2, 'pull_request_target')] },
  [jobs(2)]: { jobs: [job('ownership')] },
  [runs('preview-build.yml')]: { workflow_runs: [run(3)] },
  [jobs(3)]: { jobs: [job('build'), job('smoke')] },
});
const read = async (change: Routes = {}) => {
  const github = scriptedGitHub({ ...passing(), ...change });
  return { states: await workflowChecks(github.client, SHA), requests: github.requests };
};

describe('workflowChecks', () => {
  it('requires each check from the workflow that owns it', () => {
    expect(REQUIRED_JOBS).toEqual({
      'ci.yml': ['check'],
      'booth-ownership.yml': ['ownership'],
      'preview-build.yml': ['build', 'smoke'],
    });
  });

  it('reads every required check, and no other job, from its workflow’s run of the commit', async () => {
    const { states, requests } = await read();
    expect(states).toEqual({
      check: 'success',
      ownership: 'success',
      build: 'success',
      smoke: 'success',
    });
    expect(requests.map(({ path }) => path)).toEqual([
      `actions/workflows/ci.yml/runs?head_sha=${SHA}&per_page=100`,
      'actions/runs/1/jobs?filter=latest&per_page=100',
      `actions/workflows/booth-ownership.yml/runs?head_sha=${SHA}&per_page=100`,
      'actions/runs/2/jobs?filter=latest&per_page=100',
      `actions/workflows/preview-build.yml/runs?head_sha=${SHA}&per_page=100`,
      'actions/runs/3/jobs?filter=latest&per_page=100',
    ]);
  });

  it('takes no check from a job of the same name in another workflow', async () => {
    const { states } = await read({
      [jobs(1)]: { jobs: [job('check'), job('smoke'), job('ownership')] },
      [runs('preview-build.yml')]: { workflow_runs: [] },
      [runs('booth-ownership.yml')]: { workflow_runs: [] },
    });
    expect(states).toEqual({ check: 'success' });
  });

  it('reads a job still running as pending, and any other end as a failure', async () => {
    const { states } = await read({
      [jobs(1)]: { jobs: [job('check', null, 'in_progress')] },
      [jobs(3)]: { jobs: [job('build', 'failure'), job('smoke', 'cancelled')] },
    });
    expect(states).toEqual({
      check: 'pending',
      ownership: 'success',
      build: 'failure',
      smoke: 'failure',
    });
  });

  it('goes by the newest run in which the job ran, however GitHub orders them', async () => {
    const { states } = await read({
      [runs('ci.yml')]: { workflow_runs: [run(4), run(9), run(6)] },
      [jobs(9)]: { jobs: [job('check', 'failure')] },
      [jobs(6)]: { jobs: [job('check')] },
      [jobs(4)]: { jobs: [job('check')] },
    });
    expect(states.check).toBe('failure');
  });

  it('looks past a run that skipped the job, to the newest one that ran it', async () => {
    const { states, requests } = await read({
      [runs('preview-build.yml')]: { workflow_runs: [run(8), run(7), run(5)] },
      [jobs(8)]: { jobs: [job('build'), job('smoke', 'skipped')] },
      [jobs(7)]: { jobs: [job('build', 'failure'), job('smoke', 'failure')] },
      [jobs(5)]: { jobs: [job('smoke')] },
    });
    expect(states).toMatchObject({ build: 'success', smoke: 'failure' });
    expect(requests.map(({ path }) => path)).not.toContain(
      'actions/runs/5/jobs?filter=latest&per_page=100',
    );
  });

  it('leaves out a check that was only ever skipped, or whose workflow never ran', async () => {
    const { states } = await read({
      [jobs(3)]: { jobs: [job('build'), job('smoke', 'skipped')] },
      [runs('booth-ownership.yml')]: { workflow_runs: [] },
    });
    expect(states).toEqual({ check: 'success', build: 'success' });
  });

  it('counts only a run for a pull request, never a push’s or a dispatch’s of the same commit', async () => {
    const { states, requests } = await read({
      [runs('ci.yml')]: { workflow_runs: [run(9, 'push'), run(8, 'workflow_dispatch')] },
      [jobs(9)]: { jobs: [job('check')] },
      [jobs(8)]: { jobs: [job('check')] },
    });
    expect(states.check).toBeUndefined();
    expect(requests.map(({ path }) => path)).not.toContain(
      'actions/runs/9/jobs?filter=latest&per_page=100',
    );
  });
});
