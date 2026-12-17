/**
 * Pins what a round of the merge policy's reporter posts for a pull request
 * that isn't the factory's for a booth request: it waits for a code owner.
 */
import { describe, expect, it } from 'vitest';
import { HttpFailure } from './merge-gate-fake-github.ts';
import { SHA } from './merge-gate-world.ts';
import {
  approval,
  passingBooth,
  pull,
  request,
  runRound,
  statusOf,
} from './test-support/merge-policy-world.ts';

const PASSED = {
  context: 'carnival/merge-policy',
  state: 'success',
  description: 'Every step of the merge gate passed at this commit',
};
const NEEDS_OWNER = {
  context: 'carnival/merge-policy',
  state: 'pending',
  description: 'Waiting for a code owner other than its author to approve this commit',
};
const withRoutes = (change: object) => ({ ...passingBooth(), ...change });

describe('a pull request that isn’t the factory’s booth', () => {
  const person = pull({ user: { login: 'jedi4ever', type: 'User' }, head: head('fix-docs') });
  function head(ref: string, repo = 'elves/carnival') {
    return { ref, sha: SHA, repo: { full_name: repo } };
  }
  const only = (one: object, change: object = {}) =>
    withRoutes({ 'GET pulls?state=open': [one], ...change });

  it('waits for a code owner, and never looks for a booth request', async () => {
    const run = await runRound(only(person));
    expect(run.writes().map(({ body }) => body)).toEqual([NEEDS_OWNER]);
    const reads = run.requests.filter(({ method }) => method === 'GET');
    expect(reads.map(({ path }) => path)).toEqual([
      'pulls?state=open&per_page=100&page=1',
      'pulls/7/reviews?per_page=100&page=1',
      `commits/${SHA}/statuses?per_page=100&page=1`,
    ]);
  });

  it('passes once a code owner other than its author approves the head commit', async () => {
    const approved = { 'GET pulls/7/reviews': [approval('Joe')] };
    expect(await statusOf(only(person, approved))).toEqual({
      ...PASSED,
      description: 'Approved at this commit by code owner joe',
    });
    const own = { 'GET pulls/7/reviews': [approval('jedi4ever')] };
    expect(await statusOf(only(person, own))).toEqual(NEEDS_OWNER);
    const earlier = { 'GET pulls/7/reviews': [approval('joe', 'APPROVED', 'b'.repeat(40))] };
    expect(await statusOf(only(person, earlier))).toEqual(NEEDS_OWNER);
  });

  it('treats the factory’s pull request as its booth only from its own branch here', async () => {
    const fork = pull({ head: head('tessl/issue-5', 'holly/carnival') });
    const gone = pull({ head: { ref: 'tessl/issue-5', sha: SHA, repo: null } });
    const other = pull({ head: head('holly/issue-5') });
    const impostor = pull({ user: { login: 'tessl-app', type: 'User' } });
    for (const one of [fork, gone, other, impostor])
      expect(await statusOf(only(one))).toEqual(NEEDS_OWNER);
  });

  it('waits for a code owner on the factory’s pull request for anything but a booth request', async () => {
    const level = request({ labels: [{ name: 'level-request' }, { name: 'tessl' }] });
    expect(await statusOf(withRoutes({ 'GET issues/5': level }))).toEqual(NEEDS_OWNER);
    const unlinked = pull({ body: 'No issue.' });
    expect(await statusOf(only(unlinked))).toEqual(NEEDS_OWNER);
  });

  it('lets a code owner’s approval pass a held booth, without gating it again', async () => {
    const run = await runRound(
      withRoutes({
        'GET pulls?state=open': [pull({ labels: [{ name: 'needs-human' }] })],
        'GET pulls/7/reviews': [approval('stuart')],
      }),
    );
    expect(run.writes().map(({ body }) => body)).toEqual([
      { ...PASSED, description: 'Approved at this commit by code owner stuart' },
    ]);
    expect(run.requests.map(({ path }) => path)).not.toContain('issues/5');
  });

  it('reports on the others when one pull request can’t be read, and says the round failed', async () => {
    const other = { ...person, number: 8 };
    const run = await runRound(
      withRoutes({
        'GET pulls?state=open': [other, pull()],
        'GET pulls/8/reviews': new HttpFailure(500),
      }),
    );
    expect(run.writes()).toEqual([{ method: 'POST', path: `statuses/${SHA}`, body: PASSED }]);
    expect(run.errors).toEqual([
      '#8: Error: GET pulls/8/reviews?per_page=100&page=1 answered HTTP 500',
    ]);
    expect(run.ok).toBe(false);
  });
});
