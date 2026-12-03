import { describe, expect, it } from 'vitest';
import { handedIn, LONGEST_VOTE, MOST_VOTES, notFound, votedIssue } from './assessment-branches.ts';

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

describe('handedIn', () => {
  const missing = { stderr: 'gh: Not Found (HTTP 404)\n' };
  /** A reader of commits' files: each commit's two files, or what reading it throws. */
  const reader = (commits: Record<string, [string, string] | { throws: unknown }>) => {
    const read: string[] = [];
    const file = (commit: string, name: 'vote.json' | 'vote.sig') => {
      read.push(`${commit} ${name}`);
      const held = commits[commit] ?? { throws: missing };
      if ('throws' in held) throw held.throws;
      return name === 'vote.json' ? held[0] : held[1];
    };
    return { file, read };
  };

  it('reads each branch’s vote and its signature, without the signature’s line end', () => {
    const { file, read } = reader({ a: ['{"a":1}\n', 'sigA\n'], b: ['{"b":2}\n', ' sigB \n'] });
    expect(handedIn(['a', 'b'], file)).toEqual([
      { vote: '{"a":1}\n', signature: 'sigA' },
      { vote: '{"b":2}\n', signature: 'sigB' },
    ]);
    expect(read).toEqual(['a vote.json', 'a vote.sig', 'b vote.json', 'b vote.sig']);
  });

  it('skips a branch that holds no vote, and one whose vote is too long to be one', () => {
    const long = 'x'.repeat(LONGEST_VOTE + 1);
    const { file } = reader({ a: ['{}', 's'], b: { throws: missing }, c: [long, 's'] });
    expect(handedIn(['a', 'b', 'c', 'gone'], file)).toEqual([{ vote: '{}', signature: 's' }]);
    const most = 'x'.repeat(LONGEST_VOTE);
    expect(handedIn(['c'], reader({ c: [most, 's'] }).file)).toHaveLength(1);
  });

  it.each([
    ['a server error', { stderr: 'gh: Server Error (HTTP 502)\n' }],
    ['a rate limit', { stderr: 'gh: API rate limit exceeded (HTTP 403)\n' }],
    ['a dropped connection', new Error('connect ETIMEDOUT')],
  ])(
    'throws on %s, so a vote that is there is never taken for one that never came',
    (_w, error) => {
      const { file } = reader({ a: ['{}', 's'], b: { throws: error } });
      expect(() => handedIn(['a', 'b'], file)).toThrow();
      expect(() => handedIn(['b', 'a'], file)).toThrow();
    },
  );

  it('reads the last few branches only, however many there are', () => {
    const commits = Array.from({ length: MOST_VOTES + 3 }, (_, n) => `c${String(n)}`);
    const { file, read } = reader(Object.fromEntries(commits.map((c) => [c, ['{}', c]])));
    const votes = handedIn(commits, file);
    expect(votes).toHaveLength(MOST_VOTES);
    expect(votes.at(0)?.signature).toBe('c3');
    expect(read).toHaveLength(MOST_VOTES * 2);
  });
});
