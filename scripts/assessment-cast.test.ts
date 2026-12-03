import { generateKeyPairSync } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { ballot, type AssessedIssue } from './assessment-cast.ts';
import { fingerprint, publicKeyOf, readVote } from './assessment-vote.ts';

const SECRET = generateKeyPairSync('ed25519')
  .privateKey.export({ type: 'pkcs8', format: 'der' })
  .toString('base64');
const LISTED = [{ name: 'claude', key: publicKeyOf(SECRET) }];
const NOW = new Date('2026-12-03T12:00:00Z');
const ISSUE: AssessedIssue = {
  number: 5,
  title: 'My booth: a robin',
  body: 'A robin that hops along.',
  labels: ['booth-request'],
};
const cast = (decision: unknown, issue = ISSUE) =>
  ballot(
    typeof decision === 'string' ? decision : JSON.stringify(decision),
    issue,
    'claude',
    SECRET,
    NOW,
  );
/** The vote a decision makes, read back as the workflow reads it. */
function vote(decision: unknown, issue = ISSUE) {
  const made = cast(decision, issue);
  return typeof made === 'string' ? made : readVote(made.vote, made.signature, LISTED);
}

describe('ballot', () => {
  it('signs the decision with what the script knows: the issue, the assessor, the fingerprint and the time', () => {
    expect(vote({ verdict: 'accept' })).toEqual({
      issue: 5,
      assessor: 'claude',
      request: fingerprint('My booth: a robin', 'A robin that hops along.'),
      kind: 'booth',
      at: '2026-12-03T12:00:00.000Z',
      verdict: 'accept',
    });
  });

  it('reads the kind off the labels, and an empty body as no text', () => {
    const level = { ...ISSUE, body: null, labels: ['level-request', 'needs-info'] };
    expect(vote({ verdict: 'accept' }, level)).toMatchObject({
      kind: 'level',
      request: fingerprint('My booth: a robin', ''),
    });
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
      request: fingerprint('My booth: a robin', 'A robin that hops along.'),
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
    expect(cast({ verdict: 'accept' }, { ...ISSUE, labels: ['feedback'] })).toBe(none);
    const both = { ...ISSUE, labels: ['booth-request', 'level-request'] };
    expect(cast({ verdict: 'accept' }, both)).toBe(none);
  });
});
