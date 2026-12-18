/**
 * Whether a request's assessors agree, and what the factory then says to the
 * requester (docs/adr/0082-assessed-by-consensus.md). A decision is applied
 * when every listed assessor's current vote gives the same verdict, and a
 * question is put to the author when one asks and none declines; anything
 * else goes to a maintainer. The reply is this file's own words, with
 * the assessors' few varying words made plain text first, so an accepted
 * request gets nothing an agent wrote.
 */
import type { Assessor, Vote } from './assessment-vote.ts';
import { safeInline } from './safe-text.ts';

/** What every decision comment starts with, so the next assessment can tell one was made. */
export const DECISION_MARKER = '<!-- assess-booth-request -->';

export type Outcome =
  | { state: 'waiting'; missing: string[] }
  | { state: 'agreed'; vote: Vote }
  /** One assessor would build it and another would first ask: `vote` is the one that asks. */
  | { state: 'asked'; vote: Vote }
  | { state: 'split' };

/**
 * Where the assessors stand on issue `issue` as it reads now (`request`, its
 * fingerprint). A vote on another issue, or on the request as it read before
 * an edit, doesn't count. When they agree, the first listed assessor's vote
 * supplies the reply's words. When none declines and one or more ask, the
 * author is asked, in the words of the first listed assessor that asks
 * (docs/adr/0095-one-assessors-question-goes-to-the-author.md): a question
 * builds nothing. A decline against any other verdict is for a maintainer.
 */
export function consensus(
  votes: readonly Vote[],
  assessors: readonly Assessor[],
  issue: number,
  request: string,
): Outcome {
  const current = votes.filter((vote) => vote.issue === issue && vote.request === request);
  const cast: Vote[] = [];
  const missing: string[] = [];
  for (const { name } of assessors) {
    const vote = current.find((one) => one.assessor === name);
    if (vote) cast.push(vote);
    else missing.push(name);
  }
  const first = cast.at(0);
  if (missing.length > 0 || !first) return { state: 'waiting', missing };
  if (cast.some((vote) => vote.kind !== first.kind)) return { state: 'split' };
  if (cast.every((vote) => vote.verdict === first.verdict)) return { state: 'agreed', vote: first };
  const asks = cast.find((vote) => vote.verdict === 'needs-info');
  const declined = cast.some((vote) => vote.verdict === 'decline');
  return asks && !declined ? { state: 'asked', vote: asks } : { state: 'split' };
}

const AGAIN = "It'll be looked at again as soon as you do.";

/**
 * The fingerprint of the request a question of the factory's was asked about,
 * read off the hidden last line of that reply. It is how a later run tells
 * whether the author has changed anything since.
 */
export function askedAbout(reply: string): string | undefined {
  return /\n<!-- asked:([0-9a-f]{64}) -->$/.exec(reply)?.[1];
}

/**
 * The fingerprint of the request the assessors accepted, read off the hidden
 * last line of that reply. It is how the merge policy tells whether the
 * request still reads as it did when it was accepted (docs/specs/merge-policy.md).
 */
export function acceptedAs(reply: string): string | undefined {
  return /\n<!-- accepted:([0-9a-f]{64}) -->$/.exec(reply)?.[1];
}

/** The words for a request that needs something from its author, or undefined when the vote lacks them. */
function asking(vote: Vote, site: string): string | undefined {
  if (vote.ask === 'booth-first')
    return `Thanks, this sounds like a lovely level. Levels unlock once you have a booth on the map, so the factory will build this one after yours. Open [Your booth](${site}/issues/new?template=01-your-booth.yml) to get a booth first. Once it’s on the map, edit this issue or reply here, and your level will be looked at again.`;
  if (vote.ask === 'proposal' && vote.what && vote.proposal)
    return `Thanks, this is a lovely idea. The factory would change one part: ${safeInline(vote.what, 160)}. Here's what it can build:\n\n${safeInline(vote.proposal, 700)}\n\nTo go ahead, reply here with "Yes, build the proposal", or edit your issue. ${AGAIN}`;
  const { options } = vote;
  if (vote.ask === 'question' && options && options.length >= 2)
    return `Thanks, this is a lovely idea. Before the factory can build this, which of these is closest?\n\n${options.map((option) => `- ${safeInline(option, 200)}`).join('\n')}\n\nTo go ahead, reply here with your choice, or edit your issue. ${AGAIN}`;
  return undefined;
}

/**
 * The comment for an agreed decision on `author`'s request, with its links
 * into the repository at `site`, or undefined when the vote lacks the words
 * its verdict needs, which then goes to a maintainer.
 */
export function decisionReply(vote: Vote, author: string, site: string): string | undefined {
  const how = `[How your request is built](${site}/blob/main/docs/how-it-works.md) explains every step.`;
  let words: string | undefined;
  if (vote.verdict === 'accept') {
    const merges =
      vote.kind === 'level' ? ' A maintainer merges a level once its checks pass.' : '';
    words = `Thanks. This fits your ${vote.kind}, \`carnival/${vote.kind}s/${author.toLowerCase()}/\`, so the factory is building it now. It'll open a pull request and link it here, where you can follow each check.${merges} ${how}\n<!-- accepted:${vote.request} -->`;
  } else if (vote.verdict === 'needs-info') {
    const question = asking(vote, site);
    words = question === undefined ? undefined : `${question}\n<!-- asked:${vote.request} -->`;
  } else if (vote.reason) {
    const reason = safeInline(vote.reason, 300).replace(/[.\s]+$/, '');
    const instead = vote.instead ? ` ${safeInline(vote.instead, 300)}` : '';
    words = `Thanks for the idea. The factory can't build this one: ${reason}.${instead} You're welcome to open a new request.`;
  }
  return words === undefined ? undefined : `${DECISION_MARKER}\n${words}`;
}
