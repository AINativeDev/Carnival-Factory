/**
 * Settling a request once its assessors have voted
 * (docs/adr/0082-assessed-by-consensus.md): the one place a decision reaches
 * the issue. It runs in a workflow, from main's own code, so no assessor needs
 * to write to an issue. Votes that agree are applied in the factory's own
 * words, and one assessor's question is put to the author once; a decline
 * the other doesn't share, a vote that never comes, or a reply the vote has
 * no words for, all go to a maintainer.
 */
import { consensus, DECISION_MARKER, decisionReply } from './assessment-consensus.ts';
import { heldReply } from './assessment-held.ts';
import {
  answered,
  kindOf,
  labelOf,
  requestFingerprint,
  type RequestIssue,
} from './assessment-request.ts';
import { readVote, type Assessor, type Vote } from './assessment-vote.ts';

/** A vote as it was handed in: its text and its signature. */
export interface CastVote {
  vote: string;
  signature: string;
}

/** What settling asks of GitHub, so it can be tested without it. */
export interface SettleCalls {
  /** The issue, or undefined when there is none of that number. */
  issue(number: number): RequestIssue | undefined;
  /** The author's open issues carrying `label`, this one and any newer ones included. */
  openRequests(author: string, label: string): number[];
  votes(issue: number): CastVote[];
  label(issue: number, add: readonly string[], remove: readonly string[]): void;
  comment(issue: number, body: string): void;
  close(issue: number): void;
  dropVotes(issue: number): void;
  /** After an accept: the progress comment, and a fresh map with the booth being built. */
  started(issue: number): void;
}

/** How long an assessor may take before a maintainer is asked instead. */
export const WAIT_MINUTES = 20;
/** How far ahead of the workflow's clock a vote's time may be: clocks differ a little. */
const AHEAD_MINUTES = 5;
/** The labels that say a request already has its answer, or a person has it. */
export const SETTLED = ['tessl', 'declined', 'needs-human'];

/**
 * The sound votes on `issue` as it reads now (`request`, its fingerprint)
 * among those handed in, oldest first by the time each was signed with. A
 * vote on the request as it read before an edit or a reply is no vote on it,
 * and neither is one dated ahead of `now`: its time would outrank every later
 * vote and hold back the clock that sends a stuck request to a maintainer.
 */
function currentVotes(
  cast: readonly CastVote[],
  assessors: readonly Assessor[],
  { issue, request, now }: { issue: number; request: string; now: Date },
): Vote[] {
  const latest = now.getTime() + AHEAD_MINUTES * 60_000;
  return cast
    .map(({ vote, signature }) => readVote(vote, signature, assessors))
    .filter((vote) => vote !== undefined)
    .filter((vote) => vote.issue === issue && vote.request === request)
    .filter((vote) => Date.parse(vote.at) <= latest)
    .sort((a, b) => a.at.localeCompare(b.at));
}

/** Settles request `number`, and says what it did. */
export function settle(
  calls: SettleCalls,
  number: number,
  assessors: readonly Assessor[],
  site: string,
  now: Date,
): string {
  const dropped = () => {
    calls.dropVotes(number);
    return `#${String(number)}: not an open request waiting for its answer`;
  };
  const issue = calls.issue(number);
  if (!issue || issue.isPull || issue.state !== 'open') return dropped();
  const kind = kindOf(issue.labels);
  const has = (label: string) => issue.labels.includes(label);
  if (!kind || SETTLED.some(has)) return dropped();
  const request = requestFingerprint(issue);
  const votes = currentVotes(calls.votes(number), assessors, { issue: number, request, now });
  // The latest of each assessor's votes is the one that counts.
  const latest = [...new Map(votes.map((vote) => [vote.assessor, vote])).values()];
  const outcome = consensus(latest, assessors, number, request);
  const hold = (why: string) => {
    calls.label(number, ['needs-human'], []);
    calls.comment(number, heldReply(latest, assessors));
    calls.dropVotes(number);
    return `#${String(number)}: for a maintainer, ${why}`;
  };
  if (outcome.state === 'waiting') {
    // The clock starts at the first vote on the request as it reads now, or with none at its
    // last change. A request its author has yet to answer has no clock: it waits for them.
    const forAuthor = has('needs-info') && !answered(issue);
    const since = votes.at(0)?.at ?? (forAuthor ? now.toISOString() : issue.updatedAt);
    const overdue = now.getTime() - Date.parse(since) > WAIT_MINUTES * 60_000;
    return overdue
      ? hold(`no vote from ${outcome.missing.join(' and ')}`)
      : `#${String(number)}: waiting for ${outcome.missing.join(' and ')}`;
  }
  if (outcome.state === 'split') return hold('the assessments differ');
  // The factory asks once: still no agreement after the author's answer is for a maintainer.
  // The answer says it was asked, not the label: a run that labelled and then failed to
  // comment has asked nothing yet, and asks on the next one.
  if (outcome.state === 'asked' && answered(issue))
    return hold('the assessments still differ after the author answered');
  const { vote } = outcome;
  const reply = vote.kind === kind ? decisionReply(vote, issue.author, site) : undefined;
  if (!reply) return hold('the agreed vote has no reply to give');
  const stale = has('needs-info') ? ['needs-info'] : [];
  if (vote.verdict === 'accept') {
    // The latest request wins: the author's older open ones close as superseded.
    for (const older of calls.openRequests(issue.author, labelOf(kind))) {
      if (older >= number) continue;
      calls.comment(
        older,
        `${DECISION_MARKER}\nSuperseded by #${String(number)}: your latest request is the one the factory builds.`,
      );
      calls.close(older);
    }
    calls.label(number, ['tessl'], stale);
    calls.comment(number, reply);
    calls.started(number);
  } else if (vote.verdict === 'needs-info') {
    calls.label(number, ['needs-info'], []);
    calls.comment(number, reply);
  } else {
    calls.label(number, ['declined'], stale);
    calls.comment(number, reply);
    calls.close(number);
  }
  calls.dropVotes(number);
  return `#${String(number)}: ${vote.verdict}`;
}
