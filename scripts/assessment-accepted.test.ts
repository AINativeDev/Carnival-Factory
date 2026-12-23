/**
 * Pins how an accepted request is told from one that changed afterwards: the
 * fingerprint on the accept reply's last line, and what breaks the match
 * (docs/specs/merge-policy.md).
 */
import { describe, expect, it } from 'vitest';
import { acceptedAs, DECISION_MARKER, decisionReply } from './assessment-consensus.ts';
import {
  requestFingerprint,
  requestIssue,
  stillAsAccepted,
  type ApiComment,
  type ApiIssue,
} from './assessment-request.ts';

const AUTHOR = 7;
const ACTIONS = 41898282;
const REQUEST = 'f'.repeat(64);
const api = (change: Partial<ApiIssue> = {}): ApiIssue => ({
  title: 'My booth: a robin',
  body: 'A robin that hops along.',
  state: 'open',
  user: { login: 'Holly', id: AUTHOR },
  labels: [{ name: 'booth-request' }, { name: 'tessl' }],
  updated_at: '2026-12-03T12:00:00Z',
  ...change,
});
const comment = (id: number, by: number, body: string): ApiComment => ({
  id,
  body,
  user: { id: by },
});
/** A reply of the factory's about the request as it read with the comments `before` it. */
const reply = (id: number, mark: string, before: ApiComment[], issue = api()) =>
  comment(
    id,
    ACTIONS,
    `${DECISION_MARKER}\nThanks.\n<!-- ${mark}:${requestFingerprint(requestIssue(issue, before))} -->`,
  );
const accept = (id: number, before: ApiComment[]) => reply(id, 'accepted', before);
const question = (id: number, before: ApiComment[]) => reply(id, 'asked', before);
const read = (issue: ApiIssue, ...comments: ApiComment[]) =>
  stillAsAccepted(requestIssue(issue, comments));

describe('acceptedAs', () => {
  it('reads the fingerprint an accept reply ends with', () => {
    const vote = {
      issue: 5,
      assessor: 'claude',
      request: REQUEST,
      kind: 'booth',
      at: '2026-12-03T12:00:00.000Z',
      verdict: 'accept',
    } as const;
    expect(acceptedAs(decisionReply(vote, 'holly', 'https://github.com/o/r') ?? '')).toBe(REQUEST);
  });

  it('reads it only off a last line of its own, whole and in hex', () => {
    const accepted = `<!-- accepted:${REQUEST} -->`;
    expect(acceptedAs(`${DECISION_MARKER}\nThanks.\n${accepted}`)).toBe(REQUEST);
    expect(acceptedAs(`${DECISION_MARKER}\n${accepted}\nThanks.`)).toBeUndefined();
    expect(acceptedAs(`${DECISION_MARKER} ${accepted}`)).toBeUndefined();
    expect(acceptedAs(`Thanks.\n<!-- accepted:${REQUEST}0 -->`)).toBeUndefined();
    expect(acceptedAs(`Thanks.\n<!-- accepted:abc -->`)).toBeUndefined();
    expect(acceptedAs(`Which?\n<!-- asked:${REQUEST} -->`)).toBeUndefined();
  });
});

describe('stillAsAccepted', () => {
  it('is true while the request reads as it did when it was accepted', () => {
    expect(read(api(), accept(1, []))).toBe(true);
    expect(read(api(), accept(1, []), comment(2, 99, 'Lovely!'))).toBe(true);
  });

  it('is true for an accept that followed a question and its answer', () => {
    const asked = question(1, []);
    const answer = comment(2, AUTHOR, 'The wren.');
    expect(read(api(), asked, answer, accept(3, [asked, answer]))).toBe(true);
  });

  it('is false once the author edits the title, the body or an earlier answer', () => {
    expect(read(api({ body: 'A wren that hops.' }), accept(1, []))).toBe(false);
    expect(read(api({ title: 'My booth: a wren' }), accept(1, []))).toBe(false);
    expect(read(api({ body: null }), accept(1, []))).toBe(false);
    const asked = question(1, []);
    const answer = comment(2, AUTHOR, 'The wren.');
    const edited = comment(2, AUTHOR, 'The robin, with a network call.');
    expect(read(api(), asked, edited, accept(3, [asked, answer]))).toBe(false);
  });

  it('is false once the author says anything after the accept', () => {
    expect(read(api(), accept(1, []), comment(2, AUTHOR, 'Also add a slide.'))).toBe(false);
  });

  it('is false with no accept on record, or when a later reply of the factory’s follows it', () => {
    expect(read(api())).toBe(false);
    expect(read(api(), question(1, []))).toBe(false);
    const accepted = accept(1, []);
    expect(read(api(), accepted, question(2, [accepted]))).toBe(false);
  });

  it('reads a request with no body as it was accepted with none', () => {
    const empty = api({ body: null });
    expect(read(empty, reply(1, 'accepted', [], empty))).toBe(true);
  });
});
