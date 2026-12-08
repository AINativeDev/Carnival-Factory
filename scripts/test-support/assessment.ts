/**
 * What the assessment's tests share: two assessors with real keys, a request,
 * votes signed as an assessor signs them, and a stand-in for GitHub that
 * records every write settling makes.
 */
import { generateKeyPairSync } from 'node:crypto';
import { requestFingerprint, type RequestIssue } from '../assessment-request.ts';
import { settle, type CastVote, type SettleCalls } from '../assessment-settle.ts';
import { castVote, publicKeyOf, type Vote } from '../assessment-vote.ts';

const secret = () =>
  generateKeyPairSync('ed25519')
    .privateKey.export({ type: 'pkcs8', format: 'der' })
    .toString('base64');
export const KEYS = { claude: secret(), openai: secret() };
export const ASSESSORS = [
  { name: 'claude', key: publicKeyOf(KEYS.claude) },
  { name: 'openai', key: publicKeyOf(KEYS.openai) },
];
const SITE = 'https://github.com/o/r';
export const NOW = new Date('2026-12-03T12:00:00Z');
export const minutesAgo = (minutes: number) =>
  new Date(NOW.getTime() - minutes * 60_000).toISOString();

/** An open booth request by holly, last changed two minutes ago. */
export const request = (change: Partial<RequestIssue> = {}): RequestIssue => ({
  title: 'My booth: a robin',
  body: 'A robin that hops along.',
  state: 'open',
  author: 'holly',
  labels: ['booth-request'],
  isPull: false,
  updatedAt: minutesAgo(2),
  thread: [],
  ...change,
});

/** A vote by `assessor` on issue 5 as it reads in `issue`, signed a minute ago by `signer`. */
export function cast(
  assessor: keyof typeof KEYS,
  change: Partial<Vote> = {},
  issue = request(),
  signer = assessor,
): CastVote {
  const vote: Vote = {
    issue: 5,
    assessor,
    request: requestFingerprint(issue),
    kind: 'booth',
    at: minutesAgo(1),
    verdict: 'accept',
    ...change,
  };
  return castVote(vote, KEYS[signer]);
}

/** The same vote from both assessors. */
export const both = (change: Partial<Vote> = {}, issue = request()) => [
  cast('claude', change, issue),
  cast('openai', change, issue),
];

/** A stand-in for GitHub: the issue, the votes handed in, every write in order, and each comment in full. */
export function github(issue: RequestIssue | undefined, votes: CastVote[], open: number[] = [5]) {
  const did: string[] = [];
  const said: string[] = [];
  const calls: SettleCalls = {
    issue: () => issue,
    openRequests: (author, label) => (did.push(`list ${author} ${label}`), open),
    votes: () => votes,
    label: (n, add, remove) =>
      did.push(`label #${String(n)} +${add.join(',')} -${remove.join(',')}`),
    comment: (n, body) => {
      said.push(body);
      did.push(`comment #${String(n)} ${body.split('\n').slice(1, 2).join('').slice(0, 30)}`);
    },
    close: (n) => did.push(`close #${String(n)}`),
    dropVotes: (n) => did.push(`drop #${String(n)}`),
    started: (n) => did.push(`started #${String(n)}`),
  };
  return { did, said, says: () => settle(calls, 5, ASSESSORS, SITE, NOW) };
}

/** What settling says of an issue and its votes. */
export const outcome = (issue: RequestIssue | undefined, votes: CastVote[]) =>
  github(issue, votes).says();
