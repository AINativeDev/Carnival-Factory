import { describe, expect, it } from 'vitest';
import {
  nextComment,
  progressComment,
  progressStep,
  PROGRESS_MARKER,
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
