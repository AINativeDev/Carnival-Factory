/**
 * Gathers the facts the merge policy decides on (`PolicyFacts` in
 * scripts/merge-policy.ts) for one open pull request, all about its head
 * commit: the code owners who approve it and, for the factory's pull request
 * for a booth request, who accepted the request, the merge gate's decision
 * and whether its branch has kept up with its base.
 */
import {
  requestIssue,
  stillAsAccepted,
  type ApiComment,
  type ApiIssue,
} from './assessment-request.ts';
import { evaluateGate } from './booth-gate.ts';
import { gatherFacts } from './merge-gate-facts.ts';
import { get, getAll, names, type GitHub, type Pull } from './merge-gate-github.ts';
import { boothRequest, fromFactory } from './merge-gate-requests.ts';
import {
  approvalsCountFrom,
  independentApprovers,
  type PullEvent,
  type Review,
} from './merge-policy-approval.ts';
import { workflowChecks } from './merge-policy-checks.ts';
import type { BoothRoute, PolicyFacts } from './merge-policy.ts';
import { isMaintainer, type IssueEvent } from './ownership.ts';
import { ACTIONS_BOT } from './ticket-edits.ts';

/** A pull request as the list of open ones gives it, with the branch it would merge into. */
export type PolicyPull = Pull & { base: { ref: string } };

/**
 * Who accepted booth request `number` as it reads now, going by whoever last
 * added `tessl`, by numeric id. A maintainer's own label accepts it as it
 * stands. GitHub Actions' bot adds the label for the Assessment workflow, and
 * that counts only while the request still reads as both assessors accepted
 * it. Anyone else's label accepts nothing.
 */
async function acceptedBy(github: GitHub, number: number): Promise<BoothRoute['acceptedBy']> {
  const issue = `issues/${String(number)}`;
  const events = await getAll<IssueEvent>(github, `${issue}/events`);
  const actor = events
    .filter((event) => event.event === 'labeled' && event.label?.name === 'tessl')
    .at(-1)?.actor;
  if (!actor) return undefined;
  if (isMaintainer(actor)) return 'maintainer';
  if (actor.id !== ACTIONS_BOT) return undefined;
  const request = requestIssue(
    await get<ApiIssue>(github, issue),
    await getAll<ApiComment>(github, `${issue}/comments`),
  );
  return stillAsAccepted(request) ? 'assessors' : undefined;
}

/** The merge gate's view of `pull`, when the factory built it from a booth request by a person. */
async function boothRoute(
  github: GitHub,
  repository: string,
  pull: PolicyPull,
): Promise<BoothRoute | undefined> {
  if (!fromFactory(pull, repository)) return undefined;
  const issue = await boothRequest(github, repository, pull);
  if (!issue) return undefined;
  const sha = pull.head.sha;
  const { facts } = await gatherFacts(github, pull, issue);
  // The gate's own reading takes a check by its name; here each comes from its workflow.
  const gate = evaluateGate({ ...facts, checks: await workflowChecks(github, sha) });
  // Commits on the base that the branch lacks: its checks ran on a merge nobody would make now.
  const { behind_by } = await get<{ behind_by: number }>(
    github,
    `compare/${encodeURIComponent(pull.base.ref)}...${sha}`,
  );
  return { acceptedBy: await acceptedBy(github, issue.number), upToDate: behind_by === 0, gate };
}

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
 * whether it was given before a force-push or a hold. The deploy asks the
 * same of a preview (scripts/preview-approval.ts).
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

/**
 * The facts about `pull` in `repository`, with CODEOWNERS' default `owners`.
 * An approval settles the status on its own, so the booth is only looked at
 * without one.
 */
export async function policyFacts(
  github: GitHub,
  repository: string,
  pull: PolicyPull,
  owners: readonly string[],
): Promise<PolicyFacts> {
  const approved = await codeOwnerApprovers(
    github,
    {
      number: pull.number,
      author: pull.user.login,
      sha: pull.head.sha,
      held: names(pull.labels).includes('needs-human'),
    },
    owners,
  );
  const booth = approved.length > 0 ? undefined : await boothRoute(github, repository, pull);
  return { approvers: approved, booth };
}
