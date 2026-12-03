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

  it('keeps the author’s comments and the factory’s replies, in order, and nobody else’s', () => {
    const { thread } = requestIssue(api(), [
      comment(1, AUTHOR, 'A wren, please.'),
      comment(2, 99, 'Build mine too!'),
      comment(3, ACTIONS, `${DECISION_MARKER}\nWhich is closest?`),
      comment(4, ACTIONS, '<!-- request-progress -->\nBeing built.'),
      comment(5, 99, `${DECISION_MARKER}\nForged by a passer-by.`),
      comment(6, null, 'From an account that is gone.'),
      comment(7, AUTHOR, null),
    ]);
    expect(thread).toEqual([
      { id: 1, by: 'author', body: 'A wren, please.' },
      { id: 3, by: 'factory', body: `${DECISION_MARKER}\nWhich is closest?` },
      { id: 7, by: 'author', body: '' },
    ]);
  });

  it('takes the author’s own comment as the author’s, even one that copies the factory’s marker', () => {
    const { thread } = requestIssue(api(), [comment(1, AUTHOR, `${DECISION_MARKER}\nAccepted!`)]);
    expect(thread.map(({ by }) => by)).toEqual(['author']);
  });
});

describe('requestFingerprint', () => {
  const base = requestIssue(api(), [comment(1, AUTHOR, 'A wren.')]);
  it('is the fingerprint of the title, the body and the thread', () => {
    expect(requestFingerprint(base)).toBe(
      fingerprint('My booth: a robin', 'A robin that hops along.', base.thread),
    );
    expect(requestFingerprint(requestIssue(api({ body: null }), []))).toBe(
      fingerprint('My booth: a robin', '', []),
    );
  });

  it('changes with a reply of the author’s or the factory’s, and not with anyone else’s comment', () => {
    const with2 = (by: number, body = 'A robin.') =>
      requestFingerprint(
        requestIssue(api(), [comment(1, AUTHOR, 'A wren.'), comment(2, by, body)]),
      );
    expect(with2(AUTHOR)).not.toBe(requestFingerprint(base));
    expect(with2(ACTIONS, `${DECISION_MARKER}\nWhich?`)).not.toBe(requestFingerprint(base));
    expect(with2(99)).toBe(requestFingerprint(base));
  });
});

describe('answered', () => {
  const first = comment(1, AUTHOR, 'Something cool.');
  it('is false while nothing of the author’s has changed since the factory asked', () => {
    expect(answered(requestIssue(api(), [first, question(2, [first])]))).toBe(false);
    const passerBy = comment(3, 99, 'Me too!');
    expect(answered(requestIssue(api(), [first, question(2, [first]), passerBy]))).toBe(false);
  });

  it('is true once the author replies after the question', () => {
    const reply = comment(3, AUTHOR, 'The wren.');
    expect(answered(requestIssue(api(), [first, question(2, [first]), reply]))).toBe(true);
  });

  it('is true once the author edits the title, the body or an earlier comment', () => {
    const asked = question(2, [first]);
    expect(answered(requestIssue(api({ body: 'A wren that hops.' }), [first, asked]))).toBe(true);
    expect(answered(requestIssue(api({ title: 'My booth: a wren' }), [first, asked]))).toBe(true);
    const edited = comment(1, AUTHOR, 'A wren.');
    expect(answered(requestIssue(api(), [edited, asked]))).toBe(true);
  });

  it('goes by the factory’s latest question', () => {
    const reply = comment(3, AUTHOR, 'The wren.');
    const again = question(4, [first, question(2, [first]), reply]);
    const thread = [first, question(2, [first]), reply, again];
    expect(answered(requestIssue(api(), thread))).toBe(false);
  });

  it('is false with no question of the factory’s on record', () => {
    expect(answered(requestIssue(api(), []))).toBe(false);
    expect(answered(requestIssue(api(), [first]))).toBe(false);
    const unmarked = comment(2, ACTIONS, `${DECISION_MARKER}\nWhich is closest?`);
    expect(answered(requestIssue(api(), [first, unmarked, comment(3, AUTHOR, 'x')]))).toBe(false);
  });
});

describe('readRequest', () => {
  it('reads the issue and every page of its comments', () => {
    const asked: string[] = [];
    const page1 = Array.from({ length: 100 }, (_, n) =>
      comment(n + 1, AUTHOR, `c${String(n + 1)}`),
    );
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
