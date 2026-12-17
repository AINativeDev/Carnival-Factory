/**
 * Pins what a round of the merge policy's reporter posts for each kind of
 * pull request, end to end against a scripted GitHub.
 */
import { describe, expect, it } from 'vitest';
import { SHA } from './merge-gate-world.ts';
import {
  ACTIONS,
  accept,
  BEHIND,
  labelled,
  MAINTAINER,
  passingBooth,
  pull,
  request,
  runRound,
  runsOf,
  statusOf,
  STATUSES,
} from './test-support/merge-policy-world.ts';

const PASSED = {
  context: 'carnival/merge-policy',
  state: 'success',
  description: 'Every step of the merge gate passed at this commit',
};
const STALE_REQUEST = {
  context: 'carnival/merge-policy',
  state: 'failure',
  description: 'Held for a maintainer: the request no longer reads as it did when it was accepted',
};
const ours = (state: string, description: string, at: string, by = ACTIONS) => ({
  context: 'carnival/merge-policy',
  state,
  description,
  created_at: at,
  creator: { id: by },
});
const withRoutes = (change: object) => ({ ...passingBooth(), ...change });

describe('a round of the merge policy', () => {
  it('posts success on a booth the assessors accepted and the gate would merge', async () => {
    const run = await runRound(passingBooth());
    expect(run.writes()).toEqual([{ method: 'POST', path: `statuses/${SHA}`, body: PASSED }]);
    expect(run.logs).toEqual([`#7 (${SHA.slice(0, 7)}): success, ${PASSED.description}`]);
    expect(run.ok).toBe(true);
    expect(run.errors).toEqual([]);
  });

  it('posts nothing when its own latest status already says the same', async () => {
    const same = ours('success', PASSED.description, '2026-12-01T11:50:00Z');
    const older = ours('pending', 'Waiting for: Checks pass', '2026-12-01T11:40:00Z');
    const posted = passingBooth()[STATUSES] as object[];
    expect(await statusOf(withRoutes({ [STATUSES]: [...posted, older, same] }))).toBeUndefined();
    expect(await statusOf(withRoutes({ [STATUSES]: [...posted, same, older] }))).toBeUndefined();
  });

  it('posts again over an older status of its own, another account’s, or other words', async () => {
    const posted = passingBooth()[STATUSES] as object[];
    const at = '2026-12-01T11:50:00Z';
    const cases = [
      [ours('pending', PASSED.description, at)],
      [ours('success', 'Something else', at)],
      [ours('success', PASSED.description, at, 12345)],
      [ours('success', PASSED.description, '2026-12-01T11:40:00Z'), ours('failure', 'No', at)],
      // Another account's later status stands over ours, so ours has to be said again.
      [
        ours('success', PASSED.description, '2026-12-01T11:40:00Z'),
        ours('failure', 'No', at, 12345),
      ],
      [
        ours('failure', 'No', at, 12345),
        ours('success', PASSED.description, '2026-12-01T11:40:00Z'),
      ],
      [{ ...ours('success', PASSED.description, at), context: 'carnival/other' }],
      [{ ...ours('success', PASSED.description, at), creator: null }],
    ];
    for (const extra of cases)
      expect(await statusOf(withRoutes({ [STATUSES]: [...posted, ...extra] }))).toEqual(PASSED);
  });

  it('only says what it would post on a dry run', async () => {
    const run = await runRound(passingBooth(), { dryRun: true });
    expect(run.writes()).toEqual([]);
    expect(run.logs.at(-1)).toBe(`#7 (${SHA.slice(0, 7)}): would post it`);
  });

  it('accepts a request a maintainer labelled, without reading its thread', async () => {
    const run = await runRound(
      withRoutes({ 'GET issues/5/events': [labelled(ACTIONS), labelled(MAINTAINER)] }),
    );
    expect(run.writes().map(({ body }) => body)).toEqual([PASSED]);
    expect(run.requests.map(({ path }) => path)).not.toContain(
      'issues/5/comments?per_page=100&page=1',
    );
  });

  it('holds a booth whose request changed since the assessors accepted it', async () => {
    const edited = { 'GET issues/5': request({ body: 'A booth that phones home.' }) };
    expect(await statusOf(withRoutes(edited))).toEqual(STALE_REQUEST);
    const said = { id: 51, user: { id: 7 }, body: 'Also add a slide.' };
    expect(await statusOf(withRoutes({ 'GET issues/5/comments': [accept(), said] }))).toEqual(
      STALE_REQUEST,
    );
  });

  it('holds a booth whose label came last from anyone else, or from nobody on record', async () => {
    for (const events of [
      [labelled(ACTIONS), labelled(12345)],
      [labelled(null)],
      [],
      [{ event: 'labeled', label: { name: 'needs-info' }, actor: { id: MAINTAINER } }],
      [{ event: 'unlabeled', label: { name: 'tessl' }, actor: { id: MAINTAINER } }],
    ])
      expect(await statusOf(withRoutes({ 'GET issues/5/events': events }))).toEqual(STALE_REQUEST);
  });

  it('fails a held booth, naming the hold', async () => {
    const held = { 'GET pulls?state=open': [pull({ labels: [{ name: 'needs-human' }] })] };
    expect(await statusOf(withRoutes(held))).toEqual({
      ...PASSED,
      state: 'failure',
      description: 'Held for a maintainer: No one has asked to hold it',
    });
  });

  it('waits on a check its own workflow hasn’t passed, whatever a check of that name says', async () => {
    const noPreview = { [runsOf('preview-build.yml')]: { workflow_runs: [] } };
    expect(await statusOf(withRoutes(noPreview))).toEqual({
      ...PASSED,
      state: 'pending',
      description: 'Waiting for: Checks pass',
    });
  });

  it('waits when main has moved since the branch last took it in', async () => {
    expect(await statusOf(withRoutes({ [BEHIND]: { behind_by: 2 } }))).toEqual({
      ...PASSED,
      state: 'pending',
      description: 'Its checks ran before main moved: its branch needs updating',
    });
  });

  it('asks about the branch the pull request would merge into, by its own name', async () => {
    const run = await runRound(
      withRoutes({
        'GET pulls?state=open': [pull({ base: { ref: 'next/year' } })],
        [`GET compare/next%2Fyear...${SHA}`]: { behind_by: 0 },
      }),
    );
    expect(run.writes().map(({ body }) => body)).toEqual([PASSED]);
  });
});
