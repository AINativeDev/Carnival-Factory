/**
 * Pins what a round of the merge policy's reporter posts when it can't speak
 * for one pull request alone: a head commit several pull requests share, and
 * a pull request it couldn't read.
 */
import { describe, expect, it } from 'vitest';
import { HttpFailure } from './merge-gate-fake-github.ts';
import { SHA } from './merge-gate-world.ts';
import { sharedStatus, unreadable, type PolicyStatus } from './merge-policy.ts';
import { approval, passingBooth, pull, runRound } from './test-support/merge-policy-world.ts';

const CONTEXT = 'carnival/merge-policy';
const PASSED = 'Every step of the merge gate passed at this commit';
const NEEDS_OWNER = 'Waiting for a code owner other than its author to approve this commit';
const UNREADABLE = 'Could not be read: the reporter tries again on its next run';
const OTHER = 'b'.repeat(40);
const withRoutes = (change: object) => ({
  ...passingBooth(),
  'GET pulls/8/reviews': [],
  'GET pulls/9/reviews': [],
  'GET issues/8/events': [],
  ...change,
});
const person = (number: number, sha = SHA) =>
  pull({
    number,
    user: { login: 'jedi4ever', type: 'User' },
    head: { ref: 'fix-docs', sha, repo: { full_name: 'elves/carnival' } },
  });
const posts = (run: Awaited<ReturnType<typeof runRound>>) =>
  run.writes().map(({ path, body }) => ({ path, body }));

describe('the status of a commit several pull requests share', () => {
  const verdict = (number: number, state: PolicyStatus['state'], description = 'Words') => ({
    number,
    status: { state, description },
  });

  it('is a lone pull request’s own, word for word', () => {
    expect(sharedStatus([verdict(7, 'success', PASSED)])).toEqual({
      state: 'success',
      description: PASSED,
    });
  });

  it('is the strictest of them, naming the pull request it speaks for', () => {
    const order = ['success', 'pending', 'failure', 'error'] as const;
    order.forEach((stricter, at) => {
      for (const milder of order.slice(0, at)) {
        const expected = { state: stricter, description: '#8: Words' };
        expect(sharedStatus([verdict(7, milder), verdict(8, stricter)])).toEqual(expected);
        expect(sharedStatus([verdict(8, stricter), verdict(7, milder)])).toEqual(expected);
      }
    });
  });

  it('names the first of equals, and stays within GitHub’s 140 characters', () => {
    const long = 'x'.repeat(140);
    expect(sharedStatus([verdict(9, 'pending', long), verdict(8, 'pending')])).toEqual({
      state: 'pending',
      description: `#9: ${'x'.repeat(136)}`,
    });
  });

  it('says an unread pull request is an error, in the repository’s own words', () => {
    expect(unreadable()).toEqual({ state: 'error', description: UNREADABLE });
  });
});

describe('a round over a commit several pull requests share', () => {
  it('posts one status for it, the strictest, whichever comes first', async () => {
    const approved = { 'GET pulls/8/reviews': [approval('joe')] };
    const expected = [
      {
        path: `statuses/${SHA}`,
        body: { context: CONTEXT, state: 'pending', description: `#9: ${NEEDS_OWNER}` },
      },
    ];
    for (const open of [
      [person(8), person(9)],
      [person(9), person(8)],
    ]) {
      const run = await runRound(withRoutes({ 'GET pulls?state=open': open, ...approved }));
      expect(posts(run)).toEqual(expected);
      expect(run.logs).toEqual([`#8, #9 (${SHA.slice(0, 7)}): pending, #9: ${NEEDS_OWNER}`]);
      expect(run.ok).toBe(true);
    }
  });

  it('passes it only when every one of them passes', async () => {
    const run = await runRound(
      withRoutes({
        'GET pulls?state=open': [person(8), pull()],
        'GET pulls/8/reviews': [approval('joe')],
      }),
    );
    expect(posts(run)).toEqual([
      {
        path: `statuses/${SHA}`,
        body: {
          context: CONTEXT,
          state: 'success',
          description: '#8: Approved at this commit by code owner joe',
        },
      },
    ]);
  });
});

describe('a round with a pull request it can’t read', () => {
  it('posts each commit’s status before it reads the next, so a read that hangs holds back only what follows', async () => {
    const run = await runRound(
      withRoutes({
        'GET pulls?state=open': [pull(), person(8, OTHER)],
        [`GET commits/${OTHER}/statuses`]: [],
      }),
    );
    const asked = run.requests.map(({ method, path }) => `${method} ${path.split('?')[0] ?? ''}`);
    expect(asked.indexOf(`POST statuses/${SHA}`)).toBeGreaterThan(-1);
    expect(asked.indexOf(`POST statuses/${SHA}`)).toBeLessThan(
      asked.indexOf('GET pulls/8/reviews'),
    );
    expect(asked.at(-1)).toBe(`POST statuses/${OTHER}`);
  });

  it('posts an error on its commit, so an earlier success doesn’t stand, and goes on', async () => {
    const run = await runRound(
      withRoutes({
        'GET pulls?state=open': [person(8, OTHER), pull()],
        'GET pulls/8/reviews': new HttpFailure(500),
        [`GET commits/${OTHER}/statuses`]: [
          {
            context: CONTEXT,
            state: 'success',
            description: 'Approved at this commit by code owner joe',
            created_at: '2026-12-01T11:50:00Z',
            creator: { id: 41898282 },
          },
        ],
      }),
    );
    expect(posts(run)).toEqual([
      {
        path: `statuses/${OTHER}`,
        body: { context: CONTEXT, state: 'error', description: UNREADABLE },
      },
      {
        path: `statuses/${SHA}`,
        body: { context: CONTEXT, state: 'success', description: PASSED },
      },
    ]);
    expect(run.errors).toEqual([
      '#8: Error: GET pulls/8/reviews?per_page=100&page=1 answered HTTP 500',
    ]);
    expect(run.ok).toBe(false);
  });

  it('fails the commit it shares with a pull request that passes', async () => {
    const run = await runRound(
      withRoutes({
        'GET pulls?state=open': [pull(), person(8)],
        'GET pulls/8/reviews': new HttpFailure(500),
      }),
    );
    expect(posts(run).map(({ body }) => body)).toEqual([
      { context: CONTEXT, state: 'error', description: `#8: ${UNREADABLE}` },
    ]);
    expect(run.ok).toBe(false);
  });

  it('says so when the status itself can’t be read or posted, and reports on the rest', async () => {
    const run = await runRound(
      withRoutes({
        'GET pulls?state=open': [person(8, OTHER), pull()],
        [`GET commits/${OTHER}/statuses`]: new HttpFailure(502),
      }),
    );
    expect(posts(run).map(({ path }) => path)).toEqual([`statuses/${SHA}`]);
    expect(run.errors).toEqual([
      `#8 (${OTHER.slice(0, 7)}): Error: GET commits/${OTHER}/statuses?per_page=100&page=1 answered HTTP 502`,
    ]);
    expect(run.ok).toBe(false);
    const refused = await runRound(withRoutes({ [`POST statuses/${SHA}`]: new HttpFailure(403) }));
    expect(refused.errors).toEqual([
      `#7 (${SHA.slice(0, 7)}): Error: POST statuses/${SHA} answered HTTP 403`,
    ]);
    expect(refused.ok).toBe(false);
  });
});
