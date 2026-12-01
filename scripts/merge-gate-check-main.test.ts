import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { HttpFailure, scriptedGitHub, type Routes } from './merge-gate-fake-github.ts';
import { checkMainIfBehind } from './merge-gate-check-main.ts';
import { runMergeGate } from './merge-gate-round.ts';
import { boothPull, mergeableBooth, minutesAgo, NOW, REPOSITORY } from './merge-gate-world.ts';

/**
 * A merge by the gate's own token starts no workflows, so CI never checks
 * main after a booth merges on its own. The gate asks for that check itself.
 */
let logs: string[] = [];
beforeEach(() => {
  logs = [];
  vi.useFakeTimers({ toFake: ['Date'], now: NOW });
  vi.spyOn(console, 'log').mockImplementation((line: string) => logs.push(line));
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const CI_RUNS = 'GET actions/workflows/ci.yml/runs?branch=main';
const autoMerged = (minutes: number) =>
  boothPull({
    number: 8,
    labels: [{ name: 'auto-merged' }],
    updated_at: minutesAgo(minutes),
    merged_at: minutesAgo(minutes),
  });
const world = (lastCheck: number | undefined, closed: unknown[] = []): Routes => ({
  [CI_RUNS]: {
    workflow_runs: lastCheck === undefined ? [] : [{ created_at: minutesAgo(lastCheck) }],
  },
  'GET pulls?state=closed&sort=updated&direction=desc': closed,
});
const dispatched = (github: ReturnType<typeof scriptedGitHub>) =>
  github.requests.filter((r) => r.method === 'POST').map((r) => [r.path, r.body]);

describe('checkMainIfBehind', () => {
  it('asks CI to check main when this round merged a booth', async () => {
    const github = scriptedGitHub(world(5));
    await checkMainIfBehind(github.client, { merged: true, dryRun: false });
    expect(dispatched(github)).toEqual([['actions/workflows/ci.yml/dispatches', { ref: 'main' }]]);
    expect(logs).toContain('asked CI to check main');
  });

  it('asks again for a booth auto-merged after main was last checked, so a failed dispatch is retried', async () => {
    const github = scriptedGitHub(world(30, [autoMerged(10)]));
    await checkMainIfBehind(github.client, { merged: false, dryRun: false });
    expect(dispatched(github)).toHaveLength(1);
  });

  it('asks when CI has never checked main', async () => {
    const github = scriptedGitHub(world(undefined, [autoMerged(10)]));
    await checkMainIfBehind(github.client, { merged: false, dryRun: false });
    expect(dispatched(github)).toHaveLength(1);
  });

  it('leaves main alone once CI checked it after the last auto-merge', async () => {
    const github = scriptedGitHub(world(5, [autoMerged(10)]));
    await checkMainIfBehind(github.client, { merged: false, dryRun: false });
    expect(dispatched(github)).toEqual([]);
  });

  it('ignores pull requests a person merged, since their push starts CI itself', async () => {
    const byHand = boothPull({ number: 9, updated_at: minutesAgo(10), merged_at: minutesAgo(10) });
    const closed = boothPull({
      number: 10,
      labels: [{ name: 'auto-merged' }],
      updated_at: minutesAgo(10),
    });
    const github = scriptedGitHub(world(30, [byHand, closed]));
    await checkMainIfBehind(github.client, { merged: false, dryRun: false });
    expect(dispatched(github)).toEqual([]);
  });

  it('only says what it would do on a dry run', async () => {
    const github = scriptedGitHub(world(5));
    await checkMainIfBehind(github.client, { merged: true, dryRun: true });
    expect(dispatched(github)).toEqual([]);
    expect(logs).toContain('would ask CI to check main');
  });
});

describe('the round', () => {
  it('fails the round, but still publishes the map, when asking CI fails', async () => {
    const errors: string[] = [];
    vi.spyOn(console, 'error').mockImplementation((line: string) => errors.push(line));
    const routes = mergeableBooth();
    routes[CI_RUNS] = new HttpFailure(502);
    const github = scriptedGitHub(routes);
    const ok = await runMergeGate(github.client, { repository: REPOSITORY, dryRun: false });
    expect(ok).toBe(false);
    expect(errors[0]).toMatch(/^checking main: Error: GET actions\/workflows\/ci.yml\/runs/);
    expect(logs).toContain('published the map');
  });
});
