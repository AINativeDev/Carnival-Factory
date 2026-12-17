/**
 * The merge policy's decision (docs/specs/merge-policy.md): what the commit
 * status `carnival/merge-policy` says about a pull request's head commit.
 * GitHub can require a status before it merges anything, so the decision the
 * merge gate takes is one a direct merge can't skip
 * (docs/adr/0099-github-enforces-the-merge-decision.md). Plain functions:
 * scripts/merge-policy-facts.ts gathers the facts and
 * scripts/merge-policy-round.ts reports the result.
 */
import type { GateDecision, GateStep } from './booth-gate.ts';

/** The status's name on a commit, which the ruleset requires by this name. */
export const CONTEXT = 'carnival/merge-policy';

/** How long GitHub lets a status's description be. */
const MAX_DESCRIPTION = 140;

export interface PolicyStatus {
  state: 'success' | 'failure' | 'pending' | 'error';
  description: string;
}

/** A factory pull request built from a booth request, as the merge gate sees it. */
export interface BoothRoute {
  /**
   * Who accepted the request as it reads now: a maintainer who added `tessl`
   * themselves, or both assessors. Undefined when neither did, such as a
   * request its author changed after it was accepted.
   */
  acceptedBy: 'maintainer' | 'assessors' | undefined;
  /** Its branch holds every commit of its base, so its checks ran on what a merge would make. */
  upToDate: boolean;
  /** The merge gate's decision, with the required checks read from their own workflows. */
  gate: GateDecision;
}

export interface PolicyFacts {
  /** The code owners, other than the author, who approve the head commit. */
  approvers: readonly string[];
  /** Undefined for any pull request that isn't the factory's for a booth request. */
  booth: BoothRoute | undefined;
}

const status = (state: PolicyStatus['state'], description: string): PolicyStatus => ({
  state,
  description: description.slice(0, MAX_DESCRIPTION),
});

/** The steps' names, which are this repository's own words: nothing a participant wrote. */
const named = (steps: readonly GateStep[]) => steps.map(({ name }) => name).join(', ');

/**
 * What the status says. A code owner's approval of the head commit settles
 * any pull request: it is the person the gate's doubts are sent to. Without
 * one, only a factory pull request for a booth can pass, by the merge gate's
 * own steps: a hold or a failed step fails it, and a step still running, or
 * checks that ran before its base moved, leave it pending.
 */
export function policyStatus({ approvers, booth }: PolicyFacts): PolicyStatus {
  const approver = approvers.at(0);
  if (approver !== undefined)
    return status('success', `Approved at this commit by code owner ${approver}`);
  if (!booth)
    return status(
      'pending',
      'Waiting for a code owner other than its author to approve this commit',
    );
  const { steps } = booth.gate;
  const held = steps.filter((step) => step.hard && step.state === 'fail');
  if (held.length > 0) return status('failure', `Held for a maintainer: ${named(held)}`);
  if (booth.acceptedBy === undefined)
    return status(
      'failure',
      'Held for a maintainer: the request no longer reads as it did when it was accepted',
    );
  const failed = steps.filter((step) => step.state === 'fail');
  if (failed.length > 0) return status('failure', `Not passed: ${named(failed)}`);
  const waiting = steps.filter((step) => step.state === 'wait');
  if (waiting.length > 0) return status('pending', `Waiting for: ${named(waiting)}`);
  if (!booth.upToDate)
    return status('pending', 'Its checks ran before main moved: its branch needs updating');
  return status('success', 'Every step of the merge gate passed at this commit');
}

/**
 * What the status says when the reporter couldn't read a pull request. It
 * can't vouch for a success it posted earlier, so it says so instead of
 * leaving that one standing.
 */
export const unreadable = (): PolicyStatus =>
  status('error', 'Could not be read: the reporter tries again on its next run');

/** How much each state holds a merge back, least first. */
const strictness = (state: PolicyStatus['state']) =>
  ['success', 'pending', 'failure', 'error'].indexOf(state);

/**
 * The one status for a head commit that the pull requests in `verdicts`
 * share. A status belongs to the commit, not to a pull request, so it must
 * hold for all of them: the strictest wins, the first of equals, and says
 * which pull request it speaks for.
 */
export function sharedStatus(
  verdicts: readonly { number: number; status: PolicyStatus }[],
): PolicyStatus {
  const worst = verdicts.reduce((kept, one) =>
    strictness(one.status.state) > strictness(kept.status.state) ? one : kept,
  );
  if (verdicts.length === 1) return worst.status;
  return status(worst.status.state, `#${String(worst.number)}: ${worst.status.description}`);
}
