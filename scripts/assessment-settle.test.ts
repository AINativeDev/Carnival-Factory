import { generateKeyPairSync } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { HELD_REPLY } from './assessment-consensus.ts';
import { settle, type CastVote, type RequestIssue, type SettleCalls } from './assessment-settle.ts';
import { castVote, fingerprint, publicKeyOf, type Vote } from './assessment-vote.ts';

const secret = () =>
  generateKeyPairSync('ed25519')
    .privateKey.export({ type: 'pkcs8', format: 'der' })
    .toString('base64');
const KEYS = { claude: secret(), openai: secret() };
const ASSESSORS = [
  { name: 'claude', key: publicKeyOf(KEYS.claude) },
  { name: 'openai', key: publicKeyOf(KEYS.openai) },
];
const SITE = 'https://github.com/o/r';
const NOW = new Date('2026-12-03T12:00:00Z');
const minutesAgo = (minutes: number) => new Date(NOW.getTime() - minutes * 60_000).toISOString();

const request = (change: Partial<RequestIssue> = {}): RequestIssue => ({
  title: 'My booth: a robin',
  body: 'A robin that hops along.',
  state: 'open',
  author: 'holly',
  labels: ['booth-request'],
  isPull: false,
  createdAt: minutesAgo(2),
  ...change,
});
/** A vote by `assessor` on issue 5 as it reads in `issue`, signed `minutes` ago by `signer`. */
function cast(
  assessor: keyof typeof KEYS,
  change: Partial<Vote> = {},
  minutes = 1,
  issue = request(),
  signer = assessor,
): CastVote {
  const vote: Vote = {
    issue: 5,
    assessor,
    request: fingerprint(issue.title, issue.body ?? ''),
    kind: 'booth',
    at: minutesAgo(minutes),
    verdict: 'accept',
    ...change,
  };
  return castVote(vote, KEYS[signer]);
}
const both = (change: Partial<Vote> = {}, issue = request()) => [
  cast('claude', change, 1, issue),
  cast('openai', change, 1, issue),
];

/** A stand-in for GitHub: the issue, the votes handed in, and every write in order. */
function github(issue: RequestIssue | undefined, votes: CastVote[], open: number[] = [5]) {
  const did: string[] = [];
  const said = (n: number, body: string) =>
    did.push(`comment #${String(n)} ${(body.split('\n')[1] ?? '').slice(0, 30)}`);
  const calls: SettleCalls = {
    issue: () => issue,
    openRequests: (author, label) => (did.push(`list ${author} ${label}`), open),
    votes: () => votes,
    label: (n, add, remove) =>
      did.push(`label #${String(n)} +${add.join(',')} -${remove.join(',')}`),
    comment: said,
    close: (n) => did.push(`close #${String(n)}`),
    dropVotes: (n) => did.push(`drop #${String(n)}`),
    started: (n) => did.push(`started #${String(n)}`),
  };
  return { did, says: () => settle(calls, 5, ASSESSORS, SITE, NOW) };
}
const outcome = (issue: RequestIssue | undefined, votes: CastVote[]) => github(issue, votes).says();

describe('settle', () => {
  it('accepts when both agree: older requests close, tessl goes on, then the build is announced', () => {
    const { did, says } = github(request(), both(), [3, 5]);
    expect(says()).toBe('#5: accept');
    expect(did).toEqual([
      'list holly booth-request',
      'comment #3 Superseded by #5: your latest ',
      'close #3',
      'label #5 +tessl -',
      'comment #5 Thanks. This fits your booth, ',
      'started #5',
      'drop #5',
    ]);
  });

  it('asks again when both want more, and keeps the request open', () => {
    const more: Partial<Vote> = {
      verdict: 'needs-info',
      ask: 'question',
      options: ['A robin', 'A wren'],
    };
    const { did, says } = github(request(), both(more));
    expect(says()).toBe('#5: needs-info');
    expect(did).toEqual([
      'label #5 +needs-info -',
      'comment #5 Thanks, this is a lovely idea.',
      'drop #5',
    ]);
  });

  it('declines and closes when both decline, taking needs-info off an answered request', () => {
    const answered = request({ labels: ['booth-request', 'needs-info'] });
    const no: Partial<Vote> = { verdict: 'decline', reason: 'it mocks a real person' };
    const { did, says } = github(answered, both(no, answered));
    expect(says()).toBe('#5: decline');
    expect(did).toEqual([
      'label #5 +declined -needs-info',
      'comment #5 Thanks for the idea. The facto',
      'close #5',
      'drop #5',
    ]);
    const accepted = github(answered, both({}, answered));
    expect([accepted.says(), accepted.did[1]]).toEqual([
      '#5: accept',
      'label #5 +tessl -needs-info',
    ]);
  });

  it('builds nothing when they differ: a maintainer is asked', () => {
    const votes = [cast('claude'), cast('openai', { verdict: 'decline', reason: 'x' })];
    const { did, says } = github(request(), votes);
    expect(says()).toBe('#5: for a maintainer, the assessments differ');
    expect(did).toEqual([
      'label #5 +needs-human -',
      `comment #5 ${(HELD_REPLY.split('\n')[1] ?? '').slice(0, 30)}`,
      'drop #5',
    ]);
  });

  it('waits for the second vote, touching nothing, until the first is over twenty minutes old', () => {
    const waiting = github(request(), [cast('claude', {}, 20)]);
    expect([waiting.says(), waiting.did]).toEqual(['#5: waiting for openai', []]);
    const { did, says } = github(request(), [cast('claude', {}, 20.1)]);
    expect(says()).toBe('#5: for a maintainer, no vote from openai');
    expect(did[0]).toBe('label #5 +needs-human -');
  });

  it('asks a maintainer when no vote ever came, but not while the author is the one to answer', () => {
    const none = '#5: for a maintainer, no vote from claude and openai';
    expect(outcome(request({ createdAt: minutesAgo(21) }), [])).toBe(none);
    expect(outcome(request({ createdAt: minutesAgo(19) }), [])).toBe(
      '#5: waiting for claude and openai',
    );
    const asked = request({ createdAt: minutesAgo(500), labels: ['booth-request', 'needs-info'] });
    expect(outcome(asked, [])).toBe('#5: waiting for claude and openai');
  });

  it('counts each assessor’s latest vote, whatever order they were handed in', () => {
    const earlier = cast('openai', { verdict: 'decline', reason: 'x' }, 5);
    expect(outcome(request(), [cast('openai'), cast('claude', {}, 2), earlier])).toBe('#5: accept');
  });

  it('never counts a vote on the request as it read before, on another issue, or signed by another key', () => {
    const before = request({ body: 'Something else entirely.' });
    const waiting = '#5: waiting for openai';
    expect(outcome(request(), [cast('claude'), cast('openai', {}, 1, before)])).toBe(waiting);
    expect(outcome(request(), [cast('claude'), cast('openai', { issue: 6 })])).toBe(waiting);
    const forged = cast('openai', {}, 1, request(), 'claude');
    expect(outcome(request(), [cast('claude'), forged])).toBe(waiting);
    // Nor does another issue's old vote start this one's clock.
    expect(outcome(request(), [cast('claude'), cast('openai', { issue: 6 }, 30)])).toBe(waiting);
  });

  it('asks a maintainer when the agreed vote is for the other kind of request, or has no words', () => {
    const none = '#5: for a maintainer, the agreed vote has no reply to give';
    expect(outcome(request(), both({ kind: 'level' }))).toBe(none);
    expect(outcome(request(), both({ verdict: 'decline' }))).toBe(none);
  });

  it.each<[string, Partial<RequestIssue>]>([
    ['a pull request', { isPull: true }],
    ['closed', { state: 'closed' }],
    ['not a request', { labels: ['feedback'] }],
    ['both kinds of request', { labels: ['booth-request', 'level-request'] }],
    ['already with the factory', { labels: ['booth-request', 'tessl'] }],
    ['already declined', { labels: ['booth-request', 'declined'] }],
    ['already with a maintainer', { labels: ['booth-request', 'needs-human'] }],
  ])('only clears the votes for an issue that is %s', (_why, change) => {
    const { did, says } = github(request(change), both());
    expect(says()).toBe('#5: not an open request waiting for its answer');
    expect(did).toEqual(['drop #5']);
  });

  it('only clears the votes for an issue that isn’t there', () => {
    expect(outcome(undefined, both())).toBe('#5: not an open request waiting for its answer');
  });

  it('settles a level request the same way, and one with no text', () => {
    const level = request({ labels: ['level-request'], body: null });
    const { did, says } = github(level, both({ kind: 'level' }, level));
    expect(says()).toBe('#5: accept');
    expect(did[0]).toBe('list holly level-request');
    expect(did).toContain('comment #5 Thanks. This fits your level, ');
  });
});
