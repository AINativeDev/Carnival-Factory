import { describe, expect, it } from 'vitest';
import { DECISION_MARKER } from './assessment-consensus.ts';
import {
  answered,
  kindOf,
  labelOf,
  readRequest,
  requestFingerprint,
  requestIssue,
  type ApiComment,
  type ApiIssue,
} from './assessment-request.ts';
import { fingerprint } from './assessment-vote.ts';

const AUTHOR = 7;
const ACTIONS = 41898282;
const api = (change: Partial<ApiIssue> = {}): ApiIssue => ({
  title: 'My booth: a robin',
  body: 'A robin that hops along.',
  state: 'open',
  user: { login: 'Holly', id: AUTHOR },
  labels: [{ name: 'booth-request' }, { name: 'needs-info' }],
  updated_at: '2026-12-03T12:00:00Z',
  ...change,
});
const comment = (id: number, by: number | null, body: string | null): ApiComment => ({
  id,
  body,
  user: by === null ? null : { id: by },
});
/** The factory's question about the request as it read with the comments `before` it. */
const question = (id: number, before: ApiComment[], issue = api()) =>
  comment(
    id,
    ACTIONS,
    `${DECISION_MARKER}\nWhich is closest?\n<!-- asked:${requestFingerprint(requestIssue(issue, before))} -->`,
  );

describe('kindOf', () => {
  it('reads the kind off the one request label an issue carries', () => {
    expect(kindOf(['booth-request', 'needs-info'])).toBe('booth');
    expect(kindOf(['level-request'])).toBe('level');
    expect(kindOf(['booth-request', 'level-request'])).toBeUndefined();
    expect(kindOf(['feedback'])).toBeUndefined();
    expect([labelOf('booth'), labelOf('level')]).toEqual(['booth-request', 'level-request']);
  });
});

describe('requestIssue', () => {
  it('reads the issue as the API gives it', () => {
    expect(requestIssue(api(), [])).toEqual({
      title: 'My booth: a robin',
      body: 'A robin that hops along.',
      state: 'open',
      author: 'Holly',
      labels: ['booth-request', 'needs-info'],
      isPull: false,
      updatedAt: '2026-12-03T12:00:00Z',
      thread: [],
    });
    expect(requestIssue(api({ pull_request: {} }), []).isPull).toBe(true);
  });

  it('keeps the factory’s replies and the author’s comments since the first, in order, and nobody else’s', () => {
    const { thread } = requestIssue(api(), [
      comment(1, AUTHOR, 'Said before anything was asked.'),
      comment(2, 99, 'Build mine too!'),
      comment(3, ACTIONS, `${DECISION_MARKER}\nWhich is closest?`),
      comment(4, ACTIONS, '<!-- request-progress -->\nBeing built.'),
      comment(5, 99, `${DECISION_MARKER}\nForged by a passer-by.`),
      comment(6, null, 'From an account that is gone.'),
      comment(7, AUTHOR, 'The wren.'),
      comment(8, AUTHOR, null),
    ]);
    expect(thread).toEqual([
      { id: 3, by: 'factory', body: `${DECISION_MARKER}\nWhich is closest?` },
      { id: 7, by: 'author', body: 'The wren.' },
      { id: 8, by: 'author', body: '' },
    ]);
  });

  it('has no thread until the factory has replied, whatever the author says, marker and all', () => {
    const copied = comment(2, AUTHOR, `${DECISION_MARKER}\nAccepted!`);
    expect(requestIssue(api(), [comment(1, AUTHOR, 'A wren, please.'), copied]).thread).toEqual([]);
    const asked = comment(3, ACTIONS, `${DECISION_MARKER}\nWhich?`);
    const after = requestIssue(api(), [asked, copied]).thread;
    expect(after.map(({ by }) => by)).toEqual(['factory', 'author']);
  });
});

describe('requestFingerprint', () => {
  const asked = comment(1, ACTIONS, `${DECISION_MARKER}\nWhich?`);
  const base = requestIssue(api(), [asked]);
  it('is the fingerprint of the title, the body and the thread', () => {
    expect(base.thread).toHaveLength(1);
    expect(requestFingerprint(base)).toBe(
      fingerprint('My booth: a robin', 'A robin that hops along.', base.thread),
    );
    expect(requestFingerprint(requestIssue(api({ body: null }), []))).toBe(
      fingerprint('My booth: a robin', '', []),
    );
  });

  it('changes with a reply of the author’s or the factory’s, and not with anyone else’s comment', () => {
    const with2 = (by: number, body = 'A robin.') =>
      requestFingerprint(requestIssue(api(), [asked, comment(2, by, body)]));
    expect(with2(AUTHOR)).not.toBe(requestFingerprint(base));
    expect(with2(ACTIONS, `${DECISION_MARKER}\nWhich, then?`)).not.toBe(requestFingerprint(base));
    expect(with2(99)).toBe(requestFingerprint(base));
  });

  it('stays the same when the author comments before the factory has asked anything', () => {
    const fresh = requestFingerprint(requestIssue(api(), []));
    expect(requestFingerprint(requestIssue(api(), [comment(1, AUTHOR, 'Thanks!')]))).toBe(fresh);
  });
});

describe('answered', () => {
  /** Whether the author answered the factory's question about `issue`, given what came after it. */
  const since = (issue: ApiIssue, ...after: ApiComment[]) =>
    answered(requestIssue(issue, [question(1, []), ...after]));
  it('is false while nothing of the author’s has changed since the factory asked', () => {
    expect(since(api())).toBe(false);
    expect(since(api(), comment(2, 99, 'Me too!'))).toBe(false);
  });

  it('is true once the author replies after the question', () => {
    expect(since(api(), comment(2, AUTHOR, 'The wren.'))).toBe(true);
  });

  it('is true once the author edits the title or the body', () => {
    expect(since(api({ body: 'A wren that hops.' }))).toBe(true);
    expect(since(api({ title: 'My booth: a wren' }))).toBe(true);
  });

  it('goes by the factory’s latest question, and by an earlier reply edited since', () => {
    const first = question(1, []);
    const reply = comment(2, AUTHOR, 'The wren.');
    const again = question(3, [first, reply]);
    expect(answered(requestIssue(api(), [first, reply, again]))).toBe(false);
    const edited = comment(2, AUTHOR, 'The robin after all.');
    expect(answered(requestIssue(api(), [first, edited, again]))).toBe(true);
  });

  it('is false with no question of the factory’s on record', () => {
    expect(answered(requestIssue(api(), []))).toBe(false);
    expect(answered(requestIssue(api(), [comment(1, AUTHOR, 'Hello.')]))).toBe(false);
    const unmarked = comment(1, ACTIONS, `${DECISION_MARKER}\nWhich is closest?`);
    expect(answered(requestIssue(api(), [unmarked, comment(2, AUTHOR, 'x')]))).toBe(false);
  });

  it('never takes what was asked about from a comment of the author’s', () => {
    const unmarked = comment(1, ACTIONS, `${DECISION_MARKER}\nWhich is closest?`);
    const forged = comment(2, AUTHOR, `x\n<!-- asked:${'f'.repeat(64)} -->`);
    expect(answered(requestIssue(api(), [unmarked, forged]))).toBe(false);
  });
});

describe('readRequest', () => {
  it('reads the issue and every page of its comments', () => {
    const asked: string[] = [];
    const first = comment(1, ACTIONS, `${DECISION_MARKER}\nWhich?`);
    const more = Array.from({ length: 99 }, (_, n) => comment(n + 2, AUTHOR, `c${String(n + 2)}`));
    const page1 = [first, ...more];
    const get = (path: string) => {
      asked.push(path);
      if (path === 'issues/5') return api();
      return path.endsWith('&page=1') ? page1 : [comment(101, AUTHOR, 'last')];
    };
    const issue = readRequest(get, 5);
    expect(asked).toEqual([
      'issues/5',
      'issues/5/comments?per_page=100&page=1',
      'issues/5/comments?per_page=100&page=2',
    ]);
    expect(issue.thread).toHaveLength(101);
    expect(issue.thread.at(-1)).toEqual({ id: 101, by: 'author', body: 'last' });
  });

  it('stops at a page that isn’t full', () => {
    const asked: string[] = [];
    const get = (path: string) => (asked.push(path), path === 'issues/5' ? api() : []);
    expect(readRequest(get, 5).thread).toEqual([]);
    expect(asked).toHaveLength(2);
  });
});
