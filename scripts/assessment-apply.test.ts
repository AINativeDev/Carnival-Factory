import { describe, expect, it } from 'vitest';
import { notFound, requestsToSettle, votedIssue } from './assessment-apply.ts';

const issue = (number: number, labels: string[]) => ({
  number,
  labels: labels.map((name) => ({ name })),
});

describe('votedIssue', () => {
  it('reads the issue off a vote’s branch', () => {
    expect(votedIssue('refs/heads/assess/5/claude-1796300000')).toBe(5);
    expect(votedIssue('refs/heads/assess/367/openai-1')).toBe(367);
  });

  it.each([
    'refs/heads/assess/5',
    'refs/heads/assess/5/',
    'refs/heads/assess/five/claude-1',
    'refs/heads/assess/5/claude/again',
    'refs/heads/assess/1234567890/claude-1',
    'refs/heads/tessl/assess/5/claude-1',
    'refs/tags/assess/5/claude-1',
    'refs/heads/assess/5/claude-1\nrefs/heads/assess/6/claude-1',
  ])('reads no issue off %j', (ref) => {
    expect(votedIssue(ref)).toBeUndefined();
  });
});

describe('requestsToSettle', () => {
  it('takes each request with a vote once, lowest first, whatever else is on the branch list', () => {
    const refs = [
      'refs/heads/assess/12/claude-1',
      'refs/heads/assess/5/openai-2',
      'refs/heads/assess/12/openai-3',
      'refs/heads/main',
    ];
    expect(requestsToSettle(refs, [])).toEqual([5, 12]);
  });

  it('adds the open requests with no answer yet, so one without a vote isn’t forgotten', () => {
    const open = [
      issue(9, ['booth-request']),
      issue(8, ['level-request']),
      issue(7, ['booth-request', 'needs-info']),
      issue(6, ['booth-request', 'tessl']),
      issue(4, ['booth-request', 'declined']),
      issue(3, ['booth-request', 'needs-human']),
    ];
    expect(requestsToSettle(['refs/heads/assess/9/claude-1'], open)).toEqual([7, 8, 9]);
  });
});

describe('notFound', () => {
  it('is an issue GitHub says isn’t there', () => {
    expect(notFound({ stderr: 'gh: Not Found (HTTP 404)\n' })).toBe(true);
  });

  it.each([
    ['a server error', { stderr: 'gh: Server Error (HTTP 502)\n' }],
    ['a rate limit', { stderr: 'gh: API rate limit exceeded (HTTP 403)\n' }],
    ['a failure with nothing said', { stderr: undefined }],
    ['a failure that said something else than text', { stderr: 404 }],
    ['a plain error', new Error('connect ETIMEDOUT')],
    ['nothing', null],
    ['no failure at all', undefined],
  ])('is not %s, so its votes are kept', (_what, error) => {
    expect(notFound(error)).toBe(false);
  });
});
