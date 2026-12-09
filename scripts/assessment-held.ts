/**
 * What the factory tells a request's author when its assessors can't settle
 * it: what each of them would do, so the author and the maintainer who
 * decides can see why it waits (docs/adr/0093-a-held-request-says-why.md).
 * The sentences are this file's own. An assessor's few words, the part it
 * would change or its reason to decline, are made plain text and capped
 * first, since here they are one assessor's alone.
 */
import { DECISION_MARKER } from './assessment-consensus.ts';
import type { Assessor, Vote } from './assessment-vote.ts';
import { safeInline } from './safe-text.ts';

/** An assessor's words as plain text, without the full stop the sentence adds itself. */
const plain = (words: string, most: number) => safeInline(words, most).replace(/[.\s]+$/, '');

/** What one assessor would do with the request. */
function wouldDo(vote: Vote): string {
  if (vote.verdict === 'accept') return `would build it as a ${vote.kind}, as written`;
  if (vote.verdict === 'decline')
    return vote.reason ? `would turn it down: ${plain(vote.reason, 300)}` : 'would turn it down';
  if (vote.ask === 'booth-first') return 'would build it once you have a booth on the map';
  if (vote.ask === 'proposal')
    return vote.what
      ? `would first propose another way to do one part: ${plain(vote.what, 160)}`
      : 'would first propose another way to do part of it';
  if (vote.ask === 'question') return 'would first ask which version you mean';
  return 'would first ask something';
}

/**
 * The comment for a request held for a maintainer: one line for each listed
 * assessor, from its vote among `votes` or saying it never answered.
 */
export function heldReply(votes: readonly Vote[], assessors: readonly Assessor[]): string {
  const lines = assessors.map(({ name }) => {
    const vote = votes.find((one) => one.assessor === name);
    return `- **${name}** ${vote ? wouldDo(vote) : 'gave no answer in time'}.`;
  });
  return `${DECISION_MARKER}\nThanks for this. The factory's assessments couldn't settle it, so a maintainer will decide. You don't need to do anything, and nothing is built until then.\n\n${lines.join('\n')}`;
}
