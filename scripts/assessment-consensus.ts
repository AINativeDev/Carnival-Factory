/**
 * Whether a request's assessors agree, and what the factory then says to the
 * requester (docs/adr/0082-assessed-by-consensus.md). A decision is applied
 * only when every listed assessor's current vote gives the same verdict;
 * anything else goes to a maintainer. The reply is this file's own words, with
 * the assessors' few varying words made plain text first, so an accepted
 * request gets nothing an agent wrote.
 */
import type { Assessor, Vote } from './assessment-vote.ts';
import { safeInline } from './safe-text.ts';

/** What every decision comment starts with, so the next assessment can tell one was made. */
export const DECISION_MARKER = '<!-- assess-booth-request -->';

export type Outcome =
  { state: 'waiting'; missing: string[] } | { state: 'agreed'; vote: Vote } | { state: 'split' };

/**
 * Where the assessors stand on issue `issue` as it reads now (`request`, its
 * fingerprint). A vote on another issue, or on the request as it read before
 * an edit, doesn't count. When they agree, the first listed assessor's vote
 * supplies the reply's words.
 */
export function consensus(
  votes: readonly Vote[],
  assessors: readonly Assessor[],
  issue: number,
  request: string,
): Outcome {
  const current = votes.filter((vote) => vote.issue === issue && vote.request === request);
  const mine = assessors.map(({ name }) => current.find((vote) => vote.assessor === name));
  const missing = assessors.filter((_, n) => !mine[n]).map(({ name }) => name);
  if (missing.length > 0) return { state: 'waiting', missing };
  const cast = mine.filter((vote) => vote !== undefined);
  const first = cast.at(0);
  if (!first) return { state: 'waiting', missing: [] };
  const same = cast.every((vote) => vote.verdict === first.verdict && vote.kind === first.kind);
  return same ? { state: 'agreed', vote: first } : { state: 'split' };
}

const AGAIN = "It'll be looked at again as soon as you do.";

/** The words for a request that needs something from its author, or undefined when the vote lacks them. */
function asking(vote: Vote, site: string): string | undefined {
  if (vote.ask === 'booth-first')
    return `Thanks, this sounds like a lovely level. Levels unlock once you have a booth on the map, so the factory will build this one after yours. Open [Your booth](${site}/issues/new?template=01-your-booth.yml) to get a booth first. Once it’s on the map, edit this issue or reply here, and your level will be looked at again.`;
  if (vote.ask === 'proposal' && vote.what && vote.proposal)
    return `Thanks, this is a lovely idea. One part isn't something a ${vote.kind} can do yet: ${safeInline(vote.what, 160)}. Here's what the factory can build:\n\n${safeInline(vote.proposal, 700)}\n\nTo go ahead, reply here with "Yes, build the proposal", or edit your issue. ${AGAIN}`;
  const options = vote.options ?? [];
  if (vote.ask === 'question' && options.length >= 2)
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
    words = `Thanks. This fits your ${vote.kind}, \`carnival/${vote.kind}s/${author.toLowerCase()}/\`, so the factory is building it now. It'll open a pull request and link it here, where you can follow each check.${merges} ${how}`;
  } else if (vote.verdict === 'needs-info') {
    words = asking(vote, site);
  } else if (vote.reason) {
    const reason = safeInline(vote.reason, 300).replace(/[.\s]+$/, '');
    const instead = vote.instead ? ` ${safeInline(vote.instead, 300)}` : '';
    words = `Thanks for the idea. The factory can't build this one: ${reason}.${instead} You're welcome to open a new request.`;
  }
  return words === undefined ? undefined : `${DECISION_MARKER}\n${words}`;
}

/** The comment when the assessors don't agree, or one never answered: a person decides. */
export const HELD_REPLY = `${DECISION_MARKER}\nThanks for this. The factory's assessments didn't agree on it, so a maintainer will take a look.`;
