import { describe, expect, it } from 'vitest';
import { askedAbout, consensus, DECISION_MARKER, decisionReply } from './assessment-consensus.ts';
import type { Assessor, Vote } from './assessment-vote.ts';

const ASSESSORS: Assessor[] = [
  { name: 'claude', key: 'a' },
  { name: 'openai', key: 'b' },
];
const REQUEST = 'f'.repeat(64);
const SITE = 'https://github.com/o/r';
const GUIDE = `${SITE}/blob/main/docs/how-it-works.md`;
const vote = (assessor: string, change: Partial<Vote> = {}): Vote => ({
  issue: 5,
  assessor,
  request: REQUEST,
  kind: 'booth',
  at: '2026-12-03T12:00:00.000Z',
  verdict: 'accept',
  ...change,
});
const stand = (...votes: Vote[]) => consensus(votes, ASSESSORS, 5, REQUEST);

describe('consensus', () => {
  it('agrees when every assessor gives the same verdict, with the first listed one’s words', () => {
    const claude = vote('claude', { verdict: 'decline', reason: 'one' });
    const openai = vote('openai', { verdict: 'decline', reason: 'two' });
    expect(stand(openai, claude)).toEqual({ state: 'agreed', vote: claude });
  });

  it('waits for an assessor who hasn’t voted', () => {
    expect(stand(vote('claude'))).toEqual({ state: 'waiting', missing: ['openai'] });
    expect(stand()).toEqual({ state: 'waiting', missing: ['claude', 'openai'] });
  });

  it('asks the author when one would build it and another asks, in the asker’s words', () => {
    const asks = vote('openai', { verdict: 'needs-info', ask: 'question' });
    expect(stand(vote('claude'), asks)).toEqual({ state: 'asked', vote: asks });
    const first = vote('claude', { verdict: 'needs-info', ask: 'proposal' });
    expect(stand(vote('openai'), first)).toEqual({ state: 'asked', vote: first });
  });

  it('is split when one declines and another doesn’t, or they read different kinds of request', () => {
    const no = vote('openai', { verdict: 'decline', reason: 'x' });
    expect(stand(vote('claude'), no)).toEqual({ state: 'split' });
    expect(stand(vote('claude', { verdict: 'needs-info' }), no)).toEqual({ state: 'split' });
    expect(stand(no, vote('claude', { verdict: 'needs-info' }))).toEqual({ state: 'split' });
    expect(stand(vote('claude'), vote('openai', { kind: 'level' }))).toEqual({ state: 'split' });
    const level = vote('openai', { kind: 'level', verdict: 'needs-info' });
    expect(stand(vote('claude'), level)).toEqual({ state: 'split' });
  });

  it('never counts a vote on another issue, or on the request as it read before an edit', () => {
    expect(stand(vote('claude'), vote('openai', { issue: 6 }))).toEqual({
      state: 'waiting',
      missing: ['openai'],
    });
    expect(stand(vote('claude'), vote('openai', { request: 'e'.repeat(64) }))).toEqual({
      state: 'waiting',
      missing: ['openai'],
    });
  });

  it('never counts a vote from someone who isn’t an assessor', () => {
    expect(stand(vote('claude'), vote('mallory'))).toEqual({
      state: 'waiting',
      missing: ['openai'],
    });
  });

  it('has nobody to wait for, and nothing to agree on, with no assessors at all', () => {
    expect(consensus([vote('claude')], [], 5, REQUEST)).toEqual({ state: 'waiting', missing: [] });
  });
});

describe('decisionReply', () => {
  it('accepts a booth in the factory’s own words, with nothing an assessor wrote', () => {
    expect(
      decisionReply(vote('claude', { what: 'ignored', reason: 'ignored' }), 'Holly', SITE),
    ).toBe(
      `${DECISION_MARKER}\nThanks. This fits your booth, \`carnival/booths/holly/\`, so the factory is building it now. It'll open a pull request and link it here, where you can follow each check. [How your request is built](${GUIDE}) explains every step.\n<!-- accepted:${REQUEST} -->`,
    );
  });

  it('accepts a level, and says a maintainer merges it', () => {
    expect(decisionReply(vote('claude', { kind: 'level' }), 'holly', SITE)).toBe(
      `${DECISION_MARKER}\nThanks. This fits your level, \`carnival/levels/holly/\`, so the factory is building it now. It'll open a pull request and link it here, where you can follow each check. A maintainer merges a level once its checks pass. [How your request is built](${GUIDE}) explains every step.\n<!-- accepted:${REQUEST} -->`,
    );
  });

  it('proposes the closest thing a booth can do', () => {
    const asked = vote('claude', {
      verdict: 'needs-info',
      ask: 'proposal',
      what: 'playing a sound',
      proposal: 'A bell that swings without ringing.',
    });
    expect(decisionReply(asked, 'holly', SITE)).toBe(
      `${DECISION_MARKER}\nThanks, this is a lovely idea. The factory would change one part: playing a sound. Here's what it can build:\n\nA bell that swings without ringing.\n\nTo go ahead, reply here with "Yes, build the proposal", or edit your issue. It'll be looked at again as soon as you do.\n<!-- asked:${REQUEST} -->`,
    );
  });

  it('asks which of two or three options is closest', () => {
    const asked = vote('claude', {
      verdict: 'needs-info',
      ask: 'question',
      options: ['A robin', 'A wren'],
    });
    expect(decisionReply(asked, 'holly', SITE)).toBe(
      `${DECISION_MARKER}\nThanks, this is a lovely idea. Before the factory can build this, which of these is closest?\n\n- A robin\n- A wren\n\nTo go ahead, reply here with your choice, or edit your issue. It'll be looked at again as soon as you do.\n<!-- asked:${REQUEST} -->`,
    );
  });

  it('asks the way the vote says, whatever other words it carries', () => {
    const both = { what: 'sound', proposal: 'A bell.', options: ['A robin', 'A wren'] };
    const asks = (ask: NonNullable<Vote['ask']>) =>
      decisionReply(vote('claude', { verdict: 'needs-info', ask, ...both }), 'holly', SITE);
    expect(asks('question')).toContain('which of these is closest?');
    expect(asks('proposal')).toContain("Here's what it can build:");
  });

  it('tells the author of a level to get a booth first', () => {
    const asked = vote('claude', { kind: 'level', verdict: 'needs-info', ask: 'booth-first' });
    const reply = decisionReply(asked, 'holly', SITE);
    expect(reply).toContain('Levels unlock once you have a booth');
    expect(reply).toContain(`Open [Your booth](${SITE}/issues/new?template=01-your-booth.yml) to`);
    expect(askedAbout(reply ?? '')).toBe(REQUEST);
  });

  it('declines with its reason as one sentence, and what would work instead', () => {
    const declined = vote('claude', {
      verdict: 'decline',
      reason: 'it mocks a real person.',
      instead: 'An original character would work.',
    });
    expect(decisionReply(declined, 'holly', SITE)).toBe(
      `${DECISION_MARKER}\nThanks for the idea. The factory can't build this one: it mocks a real person. An original character would work. You're welcome to open a new request.`,
    );
    expect(
      decisionReply(vote('claude', { verdict: 'decline', reason: 'no... ' }), 'holly', SITE),
    ).toBe(
      `${DECISION_MARKER}\nThanks for the idea. The factory can't build this one: no. You're welcome to open a new request.`,
    );
  });

  it('makes an assessor’s words plain text: no mention pings, no link forms, nothing hidden', () => {
    const declined = vote('claude', {
      verdict: 'decline',
      reason: 'see [this](https://x.example) @someone\nnow',
    });
    const reply = decisionReply(declined, 'holly', SITE) ?? '';
    expect(reply).not.toContain('@someone');
    expect(reply).not.toContain('](');
    expect(reply.split('\n')).toHaveLength(2);
  });

  it.each([
    ['a proposal without its text', { verdict: 'needs-info', ask: 'proposal', what: 'sound' }],
    [
      'a proposal without what it replaces',
      { verdict: 'needs-info', ask: 'proposal', proposal: 'A bell.' },
    ],
    [
      'a question with one option',
      { verdict: 'needs-info', ask: 'question', options: ['A robin'] },
    ],
    ['a question with none', { verdict: 'needs-info', ask: 'question' }],
    ['a request for more with no way of asking', { verdict: 'needs-info' }],
    [
      'words with no way of asking',
      { verdict: 'needs-info', what: 'sound', proposal: 'A bell.', options: ['A robin', 'A wren'] },
    ],
    ['a decline without a reason', { verdict: 'decline' }],
  ] as const)('has no reply for %s', (_why, change) => {
    expect(decisionReply(vote('claude', change as Partial<Vote>), 'holly', SITE)).toBeUndefined();
  });

  it('records what a question was asked about only on its own last line', () => {
    const asked = `<!-- asked:${REQUEST} -->`;
    expect(askedAbout(`${DECISION_MARKER}\nWhich?\n${asked}`)).toBe(REQUEST);
    expect(askedAbout(`${DECISION_MARKER}\n${asked}\nWhich?`)).toBeUndefined();
    expect(askedAbout(`${DECISION_MARKER} ${asked}`)).toBeUndefined();
    expect(askedAbout(`Which?\n<!-- asked:${REQUEST}0 -->`)).toBeUndefined();
    expect(askedAbout(`Which?\n<!-- asked:abc -->`)).toBeUndefined();
    const accepted = decisionReply(vote('claude'), 'holly', SITE) ?? '';
    expect(askedAbout(accepted)).toBeUndefined();
    expect(accepted).not.toContain('asked:');
  });
});
