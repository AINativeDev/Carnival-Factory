import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { HttpFailure, scriptedGitHub, type Routes } from './merge-gate-fake-github.ts';
import { checkMainIfBehind } from './merge-gate-check-main.ts';
import { runMergeGate } from './merge-gate-round.ts';
import { MAIN_HEAD, mergeableBooth, NOW, REPOSITORY } from './merge-gate-world.ts';

/**
 * A merge by the gate's own token starts no workflows, so CI never checks
 * main after a booth merges on its own. The gate asks for that check itself,
 * whenever no full CI run has checked the commit main points at.
 */
let logs: string[] = [];
let errors: string[] = [];
beforeEach(() => {
  logs = [];
  errors = [];
  vi.useFakeTimers({ toFake: ['Date'], now: NOW });
  vi.spyOn(console, 'log').mockImplementation((line: string) => logs.push(line));
  vi.spyOn(console, 'error').mockImplementation((line: string) => errors.push(line));
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const RUNS = `GET actions/workflows/ci.yml/runs?head_sha=${MAIN_HEAD}`;
const DISPATCH = 'POST actions/workflows/ci.yml/dispatches';
const run = (event: string, status = 'completed', conclusion: string | null = 'success') => ({
  event,
  status,
  conclusion,
});
const world = (runs: unknown[]): Routes => ({
  'GET git/ref/heads/main': { object: { sha: MAIN_HEAD } },
  [RUNS]: { workflow_runs: runs },
});
const dispatches = (github: ReturnType<typeof scriptedGitHub>) =>
  github.requests.filter((r) => `${r.method} ${r.path}` === DISPATCH).map((r) => r.body);

describe('checkMainIfBehind', () => {
  it('asks CI to check main when no run has checked the commit main points at', async () => {
    const github = scriptedGitHub(world([]));
    await checkMainIfBehind(github.client, { dryRun: false });
    expect(dispatches(github)).toEqual([{ ref: 'main' }]);
    expect(logs).toEqual([`asked CI to check main at ${MAIN_HEAD.slice(0, 7)}`]);
  });

  it.each([
    ['a push run', run('push')],
    ['a dispatched run', run('workflow_dispatch')],
    ['a run that found a failure', run('push', 'completed', 'failure')],
    ['a run still queued', run('workflow_dispatch', 'queued', null)],
    ['a run in progress', run('push', 'in_progress', null)],
  ])('leaves main alone once %s checks its commit', async (_name, checked) => {
    const github = scriptedGitHub(world([checked]));
    await checkMainIfBehind(github.client, { dryRun: false });
    expect(dispatches(github)).toEqual([]);
  });

  it.each([
    ['cancelled before it ran', run('workflow_dispatch', 'completed', 'cancelled')],
    ['skipped', run('push', 'completed', 'skipped')],
    ['a run that failed to start', run('push', 'completed', 'startup_failure')],
    // A fork's pull request from a branch called main runs on this commit's
    // name, and a booth-only one checks just its folder: not a check of main.
    ['a pull request run', run('pull_request')],
  ])('asks again when the commit’s only run was %s', async (_name, unchecked) => {
    const github = scriptedGitHub(world([unchecked]));
    await checkMainIfBehind(github.client, { dryRun: false });
    expect(dispatches(github)).toEqual([{ ref: 'main' }]);
  });

  it('only says what it would do on a dry run', async () => {
    const github = scriptedGitHub(world([]));
    await checkMainIfBehind(github.client, { dryRun: true });
    expect(dispatches(github)).toEqual([]);
    expect(logs).toEqual([`would ask CI to check main at ${MAIN_HEAD.slice(0, 7)}`]);
  });
});

describe('the round', () => {
  const gate = (routes: Routes) => {
    const github = scriptedGitHub(routes);
    return { github, ok: runMergeGate(github.client, { repository: REPOSITORY, dryRun: false }) };
  };

  it('fails the round when the dispatch is refused, still publishes the map, and the next round asks again', async () => {
    const routes = { ...mergeableBooth(), ...world([]), [DISPATCH]: new HttpFailure(500) };
    const first = gate(routes);
    expect(await first.ok).toBe(false);
    expect(errors).toEqual([`checking main: Error: ${DISPATCH} answered HTTP 500`]);
    expect(logs).toContain('published the map');
    const second = gate({ ...routes, [DISPATCH]: undefined });
    await second.ok;
    expect(dispatches(second.github)).toEqual([{ ref: 'main' }]);
  });

  it('still asks CI to check main when publishing the map fails', async () => {
    const routes = {
      ...mergeableBooth(),
      ...world([]),
      'GET actions/workflows/pages.yml/runs?status=success': new HttpFailure(502),
    };
    const { github, ok } = gate(routes);
    expect(await ok).toBe(false);
    expect(errors[0]).toMatch(/^publishing the map: Error: GET actions\/workflows\/pages.yml/);
    expect(dispatches(github)).toEqual([{ ref: 'main' }]);
  });
});
