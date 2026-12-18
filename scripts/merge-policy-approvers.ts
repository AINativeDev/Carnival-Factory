/**
 * Reads who approves a pull request for the merge policy
 * (docs/specs/merge-policy.md): its reviews, and its events when one of them
 * would count. The reporter asks this (scripts/merge-policy-facts.ts), and so
 * does the deploy for a preview (scripts/preview-approval.ts), which runs
 * with no packages installed: this file and what it imports need none.
 */
import { getAll, type GitHub } from './merge-gate-github.ts';
import {
  approvalsCountFrom,
  independentApprovers,
  type PullEvent,
  type Review,
} from './merge-policy-approval.ts';

/** What approval reads of a pull request: who wrote it, the commit asked about, and whether it is held. */
export interface Approvable {
  number: number;
  author: string;
  sha: string;
  /** It carries `needs-human`. */
  held: boolean;
}

/**
 * The code owners among `owners` who approve commit `sha` of a pull request.
 * Its events are read only when a review would count by its commit, to see
 * whether it was given before a force-push or a hold.
 */
export async function codeOwnerApprovers(
  github: GitHub,
  { number, author, sha, held }: Approvable,
  owners: readonly string[],
): Promise<string[]> {
  const reviews = await getAll<Review>(github, `pulls/${String(number)}/reviews`);
  const from = { owners, author, sha };
  const byCommit = independentApprovers(reviews, { ...from, notBefore: undefined });
  if (byCommit.length === 0) return byCommit;
  const events = await getAll<PullEvent>(github, `issues/${String(number)}/events`);
  return independentApprovers(reviews, { ...from, notBefore: approvalsCountFrom(events, held) });
}
