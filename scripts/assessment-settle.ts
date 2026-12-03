/**
 * Settling a request once its assessors have voted
 * (docs/adr/0082-assessed-by-consensus.md): the one place a decision reaches
 * the issue. It runs in a workflow, from main's own code, so no assessor needs
 * to write to an issue. Votes that agree are applied in the factory's own
 * words; votes that differ, a vote that never comes, or a reply the vote has
 * no words for, all go to a maintainer.
 */
import { consensus, DECISION_MARKER, decisionReply, HELD_REPLY } from './assessment-consensus.ts';
import { fingerprint, readVote, type Assessor, type Vote } from './assessment-vote.ts';

/** A vote as it was handed in: its text and its signature. */
export interface CastVote {
  vote: string;
  signature: string;
}

/** A request, as much of the issue as settling needs. */
export interface RequestIssue {
  title: string;
  body: string | null;
  state: string;
  author: string;
  labels: readonly string[];
  isPull: boolean;
  createdAt: string;
}

/** An issue as the API gives it, as much as settling reads. */
export interface ApiIssue {
  number: number;
  title: string;
  body: string | null;
  state: string;
  user: { login: string };
  labels: { name: string }[];
  pull_request?: unknown;
  created_at: string;
}

/** What settling reads of an issue the API gave. */
export function requestIssue(issue: ApiIssue): RequestIssue {
  return {
    title: issue.title,
    body: issue.body,
    state: issue.state,
    author: issue.user.login,
    labels: issue.labels.map(({ name }) => name),
    isPull: issue.pull_request !== undefined,
    createdAt: issue.created_at,
  };
}

/** What settling asks of GitHub, so it can be tested without it. */
export interface SettleCalls {
  /** The issue, or undefined when there is none of that number. */
  issue(number: number): RequestIssue | undefined;
  /** The author's open issues carrying `label`, this one included. */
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
/** The labels that say a request already has its answer, or a person has it. */
export const SETTLED = ['tessl', 'declined', 'needs-human'];
const LABEL = { booth: 'booth-request', level: 'level-request' } as const;

/** Which kind of request an issue is: one of the two labels, never both. */
export function kindOf(labels: readonly string[]): 'booth' | 'level' | undefined {
  const booth = labels.includes(LABEL.booth);
  if (booth === labels.includes(LABEL.level)) return undefined;
  return booth ? 'booth' : 'level';
}

/** The sound votes on `issue` among those handed in, oldest first by the time each was signed with. */
function soundVotes(
  cast: readonly CastVote[],
  assessors: readonly Assessor[],
  issue: number,
): Vote[] {
  return cast
    .map(({ vote, signature }) => readVote(vote, signature, assessors))
    .filter((vote) => vote !== undefined)
    .filter((vote) => vote.issue === issue)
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
  const votes = soundVotes(calls.votes(number), assessors, number);
  // The latest of each assessor's votes is the one that counts.
  const latest = [...new Map(votes.map((vote) => [vote.assessor, vote])).values()];
  const outcome = consensus(latest, assessors, number, fingerprint(issue.title, issue.body ?? ''));
  const hold = (why: string) => {
    calls.label(number, ['needs-human'], []);
    calls.comment(number, HELD_REPLY);
    calls.dropVotes(number);
    return `#${String(number)}: for a maintainer, ${why}`;
  };
  if (outcome.state === 'waiting') {
    // The clock starts at the first vote, or with none at the request's opening. A request its
    // author has yet to answer has no clock: it waits for them.
    const since = votes.at(0)?.at ?? (has('needs-info') ? now.toISOString() : issue.createdAt);
    const overdue = now.getTime() - Date.parse(since) > WAIT_MINUTES * 60_000;
    return overdue
      ? hold(`no vote from ${outcome.missing.join(' and ')}`)
      : `#${String(number)}: waiting for ${outcome.missing.join(' and ')}`;
  }
  if (outcome.state === 'split') return hold('the assessments differ');
  const { vote } = outcome;
  const reply = vote.kind === kind ? decisionReply(vote, issue.author, site) : undefined;
  if (!reply) return hold('the agreed vote has no reply to give');
  const stale = has('needs-info') ? ['needs-info'] : [];
  if (vote.verdict === 'accept') {
    // The latest request wins: the author's older open ones close as superseded.
    for (const older of calls.openRequests(issue.author, LABEL[kind])) {
      if (older === number) continue;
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
