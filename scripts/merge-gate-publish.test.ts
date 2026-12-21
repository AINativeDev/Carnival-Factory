import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { HttpFailure, scriptedGitHub, type Routes } from './merge-gate-fake-github.ts';
import { publishIfBehind } from './merge-gate-publish.ts';
import { MAIN_HEAD, NOW } from './merge-gate-world.ts';

/**
 * The map publishes main only once full CI passed on it
 * (docs/adr/0100-the-map-publishes-after-full-ci.md), and the CI run the gate
 * asks for after a merge starts no deploy when it ends: its own token's runs
 * start no workflows. So the deploy the gate dispatched at the merge left the
 * map waiting, and the gate dispatches it again once that CI run has passed.
 */
let logs: string[] = [];
beforeEach(() => {
  logs = [];
  vi.spyOn(console, 'log').mockImplementation((line: string) => logs.push(line));
});
afterEach(() => vi.restoreAllMocks());

const ago = (minutes: number) => new Date(NOW.getTime() - minutes * 60_000).toISOString();
const DISPATCH = 'POST actions/workflows/pages.yml/dispatches';
const CI = `GET actions/workflows/ci.yml/runs?head_sha=${MAIN_HEAD}`;

/** A CI run of main's commit, by default a dispatched one that passed 10 minutes ago. */
const ci = (id: number, changes: Record<string, unknown> = {}) => ({
  id,
  head_sha: MAIN_HEAD,
  head_branch: 'main',
  event: 'workflow_dispatch',
  status: 'completed',
  conclusion: 'success',
  updated_at: ago(10),
  ...changes,
});

/** The map last published 30 minutes ago, with nothing merged or held since. */
const world = (runs: unknown[], changes: Routes = {}): Routes => ({
  'GET actions/workflows/pages.yml/runs?status=success': {
    workflow_runs: [{ created_at: ago(30) }],
  },
  'GET actions/workflows/pages.yml/runs?status=in_progress': { workflow_runs: [] },
  'GET pulls?state=closed&sort=updated&direction=desc': [],
  'GET git/ref/heads/main': { object: { sha: MAIN_HEAD } },
  [CI]: { workflow_runs: runs },
  ...changes,
});

interface Round {
  merged?: boolean;
  dryRun?: boolean;
  held?: number[];
}
async function publish(routes: Routes, round: Round = {}) {
  const github = scriptedGitHub(routes);
  const ok = await publishIfBehind(github.client, {
    merged: round.merged ?? false,
    held: new Set(round.held),
    dryRun: round.dryRun ?? false,
  });
  const asked = github.requests.map((r) => `${r.method} ${r.path.split('?')[0] ?? ''}`);
  return { ok, asked, dispatched: asked.filter((r) => r === DISPATCH).length };
}

describe('publishing the map once CI passed on main', () => {
  it('dispatches the deploy when full CI passed on main after the last publish', async () => {
    expect(await publish(world([ci(1)]))).toMatchObject({ ok: true, dispatched: 1 });
    expect(logs).toEqual(['published the map']);
  });

  it('counts a push’s run too, and a map never published', async () => {
    expect((await publish(world([ci(1, { event: 'push' })]))).dispatched).toBe(1);
    const never = { 'GET actions/workflows/pages.yml/runs?status=success': { workflow_runs: [] } };
    expect((await publish(world([ci(1, { updated_at: ago(600) })], never))).dispatched).toBe(1);
  });

  it('leaves the map alone when the last publish started after CI passed', async () => {
    expect((await publish(world([ci(1, { updated_at: ago(40) })]))).dispatched).toBe(0);
    expect((await publish(world([ci(1, { updated_at: ago(30) })]))).dispatched).toBe(0);
    expect(logs).toEqual([]);
  });

  it.each([
    ['is still running', { status: 'in_progress', conclusion: null }],
    ['failed', { conclusion: 'failure' }],
  ])('leaves it alone when a newer full run %s', async (_name, changes) => {
    expect((await publish(world([ci(1), ci(2, changes)]))).dispatched).toBe(0);
  });

  it.each([
    ['a pull request’s run', { event: 'pull_request' }],
    ['a run of another branch', { head_branch: 'tessl/issue-7' }],
  ])('takes %s for no check of main', async (_name, changes) => {
    expect((await publish(world([ci(2, changes)]))).dispatched).toBe(0);
    expect((await publish(world([ci(1), ci(2, changes)]))).dispatched).toBe(1);
  });

  it('goes by the newest full run, even one that ended before the last publish', async () => {
    // The deploy reads the newest run too: an older one run again and passing changes nothing.
    const failedBefore = ci(2, { conclusion: 'failure', updated_at: ago(40) });
    expect((await publish(world([ci(1), failedBefore]))).dispatched).toBe(0);
  });

  it('still publishes for a held pull request when main’s CI can’t be read', async () => {
    const held = {
      'GET issues/7/events': [
        { event: 'labeled', label: { name: 'needs-human' }, created_at: ago(5) },
      ],
      [CI]: new HttpFailure(502),
    };
    const { ok, asked, dispatched } = await publish(world([], held), { held: [7] });
    expect({ ok, dispatched }).toEqual({ ok: true, dispatched: 1 });
    expect(asked).not.toContain('GET actions/workflows/ci.yml/runs');
    await expect(publish(world([], { [CI]: new HttpFailure(502) }))).rejects.toThrow('HTTP 502');
  });

  it('leaves it alone when no run has checked main’s commit, or a deploy is running', async () => {
    expect((await publish(world([]))).dispatched).toBe(0);
    const running = {
      'GET actions/workflows/pages.yml/runs?status=in_progress': { workflow_runs: [{}] },
    };
    expect((await publish(world([ci(1)], running))).dispatched).toBe(0);
  });

  it('only says what it would do on a dry run', async () => {
    expect((await publish(world([ci(1)]), { dryRun: true })).dispatched).toBe(0);
    expect(logs).toEqual(['would publish the map']);
  });

  it('reads no CI when a merge this round already says to publish', async () => {
    const { asked, dispatched } = await publish(world([]), { merged: true });
    expect(dispatched).toBe(1);
    expect(asked).not.toContain('GET actions/workflows/ci.yml/runs');
  });
});
