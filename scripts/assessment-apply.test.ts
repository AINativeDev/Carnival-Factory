import { describe, expect, it } from 'vitest';
import { requestsToSettle, votedIssue } from './assessment-apply.ts';
import { requestIssue, type ApiIssue } from './assessment-settle.ts';

const issue = (number: number, labels: string[], change: Partial<ApiIssue> = {}): ApiIssue => ({
  number,
  title: 'My booth: a robin',
  body: 'A robin that hops along.',
  state: 'open',
  user: { login: 'Holly' },
  labels: labels.map((name) => ({ name })),
  created_at: '2026-12-03T12:00:00Z',
  ...change,
});

describe('requestIssue', () => {
  it('reads what settling needs off the API’s issue', () => {
    expect(requestIssue(issue(5, ['booth-request', 'needs-info']))).toEqual({
      title: 'My booth: a robin',
      body: 'A robin that hops along.',
      state: 'open',
      author: 'Holly',
      labels: ['booth-request', 'needs-info'],
      isPull: false,
      createdAt: '2026-12-03T12:00:00Z',
    });
    expect(requestIssue(issue(5, [], { pull_request: {} })).isPull).toBe(true);
  });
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

  it('adds the open requests nobody has answered, so one without a vote isn’t forgotten', () => {
    const open = [
      issue(9, ['booth-request']),
      issue(8, ['level-request']),
      issue(7, ['booth-request', 'needs-info']),
      issue(6, ['booth-request', 'tessl']),
      issue(4, ['booth-request', 'declined']),
      issue(3, ['booth-request', 'needs-human']),
      issue(2, ['booth-request'], { pull_request: {} }),
    ];
    expect(requestsToSettle(['refs/heads/assess/9/claude-1'], open)).toEqual([8, 9]);
  });
});
