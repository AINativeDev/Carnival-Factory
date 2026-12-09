import { describe, expect, it } from 'vitest';
import { DECISION_MARKER } from './assessment-consensus.ts';
import { heldReply } from './assessment-held.ts';
import type { Assessor, Vote } from './assessment-vote.ts';

const ASSESSORS: Assessor[] = [
  { name: 'claude', key: 'a' },
  { name: 'openai', key: 'b' },
];
const vote = (assessor: string, change: Partial<Vote> = {}): Vote => ({
  issue: 5,
  assessor,
  request: 'f'.repeat(64),
  kind: 'booth',
  at: '2026-12-03T12:00:00.000Z',
  verdict: 'accept',
  ...change,
});
const START = `${DECISION_MARKER}\nThanks for this. The factory's assessments couldn't settle it, so a maintainer will decide. You don't need to do anything, and nothing is built until then.\n\n`;
/** The reply's lines after its opening, one per assessor. */
const lines = (...votes: Vote[]) => {
  const reply = heldReply(votes, ASSESSORS);
  expect(reply.startsWith(START)).toBe(true);
  return reply.slice(START.length).split('\n');
};

describe('heldReply', () => {
  it('says what each assessor would do, in the order they are listed', () => {
    const proposal = vote('openai', {
      verdict: 'needs-info',
      ask: 'proposal',
      what: 'a tree that flashes brighter on tap.',
      proposal: 'A tree that glows.',
    });
    expect(lines(proposal, vote('claude'))).toEqual([
      '- **claude** would build it as a booth, as written.',
      '- **openai** would first propose another way to do one part: a tree that flashes brighter on tap.',
    ]);
  });

  it('gives a decline its reason, and names a level read as a level', () => {
    const no = vote('claude', { verdict: 'decline', reason: 'it mocks a real person. ' });
    expect(lines(no, vote('openai', { kind: 'level' }))).toEqual([
      '- **claude** would turn it down: it mocks a real person.',
      '- **openai** would build it as a level, as written.',
    ]);
    expect(lines(vote('claude', { verdict: 'decline' }), vote('openai'))[0]).toBe(
      '- **claude** would turn it down.',
    );
  });

  it('tells a question, a level waiting for a booth, a proposal with no words and a bare ask apart', () => {
    const asks = (change: Partial<Vote>) =>
      lines(vote('claude', { verdict: 'needs-info', ...change }), vote('openai'))[0];
    expect(asks({ ask: 'question', options: ['A robin', 'A wren'] })).toBe(
      '- **claude** would first ask which version you mean.',
    );
    expect(asks({ ask: 'booth-first' })).toBe(
      '- **claude** would build it once you have a booth on the map.',
    );
    expect(asks({ ask: 'proposal' })).toBe(
      '- **claude** would first propose another way to do part of it.',
    );
    expect(asks({ ask: 'question', what: 'x' })).toBe(
      '- **claude** would first ask which version you mean.',
    );
    expect(asks({})).toBe('- **claude** would first ask something.');
  });

  it('says which assessor never answered', () => {
    expect(lines(vote('openai'))).toEqual([
      '- **claude** gave no answer in time.',
      '- **openai** would build it as a booth, as written.',
    ]);
  });

  it('makes an assessor’s words plain text, and caps them', () => {
    const [line = ''] = lines(
      vote('claude', {
        verdict: 'decline',
        reason: `@holly **see**\n[this](x) ${'a'.repeat(400)}`,
      }),
    );
    expect(line).not.toContain('@holly');
    expect(line).not.toContain('\n');
    expect(line).not.toContain('**see**');
    expect(line.length).toBeLessThan(360);
    const [what = ''] = lines(
      vote('claude', { verdict: 'needs-info', ask: 'proposal', what: 'b'.repeat(400) }),
    );
    expect(what.length).toBeLessThan(250);
  });
});
