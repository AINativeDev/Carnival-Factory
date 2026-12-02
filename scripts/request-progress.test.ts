import { describe, expect, it } from 'vitest';
import {
  advance,
  nextComment,
  progressComment,
  progressStep,
  PROGRESS_MARKER,
  type GitHubCalls,
  type Progress,
} from './request-progress.ts';

const GUIDE = 'https://github.com/o/r/blob/main/docs/how-it-works.md';
const request = (change: Partial<Progress['issue']> = {}): Progress['issue'] => ({
  number: 5,
  state: 'open',
  labels: ['booth-request', 'tessl'],
  ...change,
});

describe('progressComment', () => {
  it('says the booth is being built, before there is a pull request', () => {
    expect(progressComment('booth', undefined, GUIDE)).toBe(
      `${PROGRESS_MARKER}\nThe factory is building your booth now. This comment updates when its pull request opens. [How your request is built](${GUIDE}) explains each step.`,
    );
  });

  it('says the booth is built and where to follow it, once there is one', () => {
    expect(progressComment('booth', 7, GUIDE)).toBe(
      `${PROGRESS_MARKER}\nYour booth is built: #7 is being checked now, and it merges on its own once every check passes. A preview link appears on that pull request. [How your request is built](${GUIDE}) explains each step.`,
    );
  });

  it('says a level waits for a maintainer, since levels never merge on their own', () => {
    expect(progressComment('level', undefined, GUIDE)).toContain('building your level now');
    expect(progressComment('level', 7, GUIDE)).toContain(
      'Your level is built: #7 is being checked now, and a maintainer merges it.',
    );
  });
});

describe('progressStep', () => {
  it('comments on an open booth or level request the factory has', () => {
    expect(progressStep(request())).toBe('booth');
    expect(progressStep(request({ labels: ['tessl', 'level-request'] }))).toBe('level');
  });

  it.each([
    ['closed', request({ state: 'closed' })],
    ['not with the factory', request({ labels: ['booth-request'] })],
    ['not a request', request({ labels: ['tessl', 'main-broken'] })],
    [
      'both a booth and a level request',
      request({ labels: ['tessl', 'booth-request', 'level-request'] }),
    ],
  ])('says nothing on an issue that is %s', (_why, issue) => {
    expect(progressStep(issue)).toBeUndefined();
  });
});

describe('nextComment', () => {
  const building = progressComment('booth', undefined, GUIDE);
  const built = progressComment('booth', 7, GUIDE);

  it('writes the first comment when there is none', () => {
    expect(nextComment(undefined, building)).toBe(building);
  });

  it('moves the comment on from being built to built', () => {
    expect(nextComment(building, built)).toBe(built);
  });

  it('never moves it back: a label event that comes again leaves the pull request’s link', () => {
    expect(nextComment(built, building)).toBeUndefined();
  });

  it('writes nothing when the comment already says it', () => {
    expect(nextComment(built, built)).toBeUndefined();
    expect(nextComment(building, building)).toBeUndefined();
  });

  it('takes a newer pull request’s link over an older one', () => {
    const newer = progressComment('booth', 9, GUIDE);
    expect(nextComment(built, newer)).toBe(newer);
  });
});

describe('advance', () => {
  const REPO = 'o/r';
  const factory = { login: 'tessl-app[bot]', id: 2, type: 'Bot' };
  const issue = (labels: string[], state = 'open') => ({
    number: 5,
    state,
    labels: labels.map((name) => ({ name })),
  });
  /** A stand-in for GitHub: what it answers, the progress comment on the request, and what was written. */
  function github(answers: Record<string, unknown>, existing?: { id: number; body: string }) {
    const written: { method: string; path: string; body: string }[] = [];
    const calls: GitHubCalls = {
      get: (path) => answers[path],
      progressComment: () => existing,
      write: (method, path, body) => {
        written.push({ method, path, body });
        if (method === 'POST') existing = { id: 99, body };
        else if (existing) existing = { ...existing, body };
      },
    };
    return { calls, written };
  }
  const answers = {
    'repos/o/r/issues/5': issue(['booth-request', 'tessl']),
    'repos/o/r/pulls/7': { user: factory, body: 'Closes #5' },
  };

  it('posts one comment when the request is handed over, then updates that same comment', () => {
    const { calls, written } = github(answers);
    expect(advance(calls, 'issue', 5, REPO, GUIDE)).toBe('#5: being built');
    expect(advance(calls, 'pull', 7, REPO, GUIDE)).toBe('#5: built');
    expect(written).toEqual([
      {
        method: 'POST',
        path: 'repos/o/r/issues/5/comments',
        body: progressComment('booth', undefined, GUIDE),
      },
      {
        method: 'PATCH',
        path: 'repos/o/r/issues/comments/99',
        body: progressComment('booth', 7, GUIDE),
      },
    ]);
  });

  it('writes nothing when the label event comes again after the pull request opened', () => {
    const { calls, written } = github(answers, {
      id: 99,
      body: progressComment('booth', 7, GUIDE),
    });
    expect(advance(calls, 'issue', 5, REPO, GUIDE)).toBe(
      '#5: the comment already says as much or more',
    );
    expect(written).toEqual([]);
  });

  it.each([
    [
      'a pull request someone other than the factory opened',
      { 'repos/o/r/pulls/7': { user: { login: 'ana', id: 1, type: 'User' }, body: 'Closes #5' } },
    ],
    [
      'a factory pull request that names no issue',
      { 'repos/o/r/pulls/7': { user: factory, body: null } },
    ],
    [
      'a request that is closed',
      { 'repos/o/r/issues/5': issue(['booth-request', 'tessl'], 'closed') },
    ],
    [
      'a number that is a pull request, not an issue',
      { 'repos/o/r/issues/5': { ...issue(['booth-request', 'tessl']), pull_request: {} } },
    ],
  ])('says nothing for %s', (_why, change) => {
    const { calls, written } = github({ ...answers, ...change });
    expect(advance(calls, 'pull', 7, REPO, GUIDE)).toBe(
      'Not a booth or level request with the factory: nothing to say.',
    );
    expect(written).toEqual([]);
  });
});
