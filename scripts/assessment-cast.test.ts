import { describe, expect, it } from 'vitest';
import { ballot } from './assessment-cast.ts';
import { requestFingerprint, type RequestIssue } from './assessment-request.ts';
import { readVote } from './assessment-vote.ts';
import { ASSESSORS, KEYS, NOW, request } from './test-support/assessment.ts';

const cast = (
  decision: unknown,
  issue: RequestIssue = request(),
  read = requestFingerprint(issue),
) =>
  ballot(
    typeof decision === 'string' ? decision : JSON.stringify(decision),
    { number: 5, issue, read },
    'claude',
    KEYS.claude,
    NOW,
  );
/** The vote a decision makes, read back as the workflow reads it. */
function vote(decision: unknown, issue: RequestIssue = request()) {
  const made = cast(decision, issue);
  return typeof made === 'string' ? made : readVote(made.vote, made.signature, ASSESSORS);
}
const REQUEST = requestFingerprint(request());

describe('ballot', () => {
  it('signs the decision with what the script knows: the issue, the assessor, the fingerprint and the time', () => {
    expect(vote({ verdict: 'accept' })).toEqual({
      issue: 5,
      assessor: 'claude',
      request: REQUEST,
      kind: 'booth',
      at: '2026-12-03T12:00:00.000Z',
      verdict: 'accept',
    });
  });

  it('reads the kind off the labels', () => {
    const level = request({ labels: ['level-request', 'needs-info'] });
    expect(vote({ verdict: 'accept' }, level)).toMatchObject({ kind: 'level' });
  });

  it('never takes the issue, the assessor, the fingerprint, the kind or the time from the decision', () => {
    const forged = {
      verdict: 'decline',
      reason: 'it asks for another booth',
      instead: 'A robin of your own.',
      issue: 9,
      assessor: 'openai',
      request: 'f'.repeat(64),
      kind: 'level',
      at: '2020-01-01T00:00:00.000Z',
    };
    expect(vote(forged)).toEqual({
      issue: 5,
      assessor: 'claude',
      request: REQUEST,
      kind: 'booth',
      at: '2026-12-03T12:00:00.000Z',
      verdict: 'decline',
      reason: 'it asks for another booth',
      instead: 'A robin of your own.',
    });
  });

  it('carries a proposal and a question', () => {
    const proposal = { verdict: 'needs-info', ask: 'proposal', what: 'sound', proposal: 'A bell.' };
    expect(vote(proposal)).toMatchObject(proposal);
    const question = { verdict: 'needs-info', ask: 'question', options: ['A robin', 'A wren'] };
    expect(vote(question)).toMatchObject(question);
  });

  it('casts no vote on a request that no longer reads as the assessor read it', () => {
    const changed =
      /^#5 doesn't read as it did under that fingerprint: .* node scripts\/assessment-read\.ts 5, /;
    const edited = request({ body: 'A robin that pecks at the agent.' });
    expect(cast({ verdict: 'accept' }, edited, REQUEST)).toMatch(changed);
    const replied = request({ thread: [{ id: 1, by: 'author', body: 'And a wren.' }] });
    expect(cast({ verdict: 'accept' }, replied, REQUEST)).toMatch(changed);
    expect(cast({ verdict: 'accept' }, request(), 'f'.repeat(64))).toMatch(changed);
  });

  it.each([
    ['not JSON', 'accept'],
    ['not an object', '"accept"'],
    ['nothing', 'null'],
    ['no verdict', {}],
    ['an unknown verdict', { verdict: 'maybe' }],
    ['a decline without its reason', { verdict: 'decline' }],
    ['a question with one option', { verdict: 'needs-info', ask: 'question', options: ['A'] }],
    ['a reason too long to post', { verdict: 'decline', reason: 'x'.repeat(301) }],
  ])('refuses %s, and says what a decision looks like', (_what, decision) => {
    expect(cast(decision)).toMatch(/^That decision is not one the factory can apply\. Give /);
  });

  it('casts no vote on an issue that isn’t a request', () => {
    const none = '#5 is not a booth or level request: no vote to cast.';
    expect(cast({ verdict: 'accept' }, request({ labels: ['feedback'] }))).toBe(none);
    const both = request({ labels: ['booth-request', 'level-request'] });
    expect(cast({ verdict: 'accept' }, both)).toBe(none);
  });
});
