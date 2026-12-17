/**
 * One round of the merge policy's reporter (docs/specs/merge-policy.md): for
 * every open pull request, gather the facts and decide with `policyStatus`,
 * then post one commit status per head commit when it changed. It writes
 * nothing else: no label, no comment, no merge and no deploy.
 */
import { getAll, type GitHub } from './merge-gate-github.ts';
import { policyFacts, type PolicyPull } from './merge-policy-facts.ts';
import {
  CONTEXT,
  policyStatus,
  sharedStatus,
  unreadable,
  type PolicyStatus,
} from './merge-policy.ts';
import { ACTIONS_BOT } from './ticket-edits.ts';

/** A commit status as the API gives it, as much as telling ours apart reads. */
interface Posted {
  context: string;
  state: string;
  description: string | null;
  created_at: string;
  creator: { id: number } | null;
}

/** What one open pull request's own status would be. */
interface Verdict {
  number: number;
  status: PolicyStatus;
}

/**
 * Posts `status` on commit `sha`, unless the latest one of that name already
 * says the same and is GitHub Actions' bot's: a commit keeps every status it
 * was ever given, and GitHub stops taking more after a thousand. Another
 * account's later status stands over ours, so ours is posted again.
 */
async function report(
  github: GitHub,
  { sha, where }: { sha: string; where: string },
  status: PolicyStatus,
  dryRun: boolean,
) {
  const posted = await getAll<Posted>(github, `commits/${sha}/statuses`);
  const latest = posted
    .filter((one) => one.context === CONTEXT)
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .at(0);
  const said =
    latest?.creator?.id === ACTIONS_BOT &&
    latest.state === status.state &&
    latest.description === status.description;
  if (said) return;
  if (dryRun) console.log(`${where}: would post it`);
  else await github.call('POST', `statuses/${sha}`, { context: CONTEXT, ...status });
}

/**
 * Reports on every open pull request in `repository`, forks' included: one
 * status per head commit, which holds for every pull request that shares it.
 * A pull request that can't be read gets an error, so an earlier success
 * doesn't stand. Returns false when anything failed; the rest is still
 * reported on.
 */
export async function reportMergePolicy(
  github: GitHub,
  options: { repository: string; owners: readonly string[]; dryRun: boolean },
): Promise<boolean> {
  const { repository, owners, dryRun } = options;
  let ok = true;
  // A status belongs to a commit, so the pull requests are taken a commit at a time.
  const commits = new Map<string, PolicyPull[]>();
  for (const pull of await getAll<PolicyPull>(github, 'pulls?state=open'))
    commits.set(pull.head.sha, [...(commits.get(pull.head.sha) ?? []), pull]);
  // Each commit's status is posted before the next is read: a read that hangs
  // until the job's time limit then holds back only the commits after it.
  for (const [sha, pulls] of commits) {
    const verdicts: Verdict[] = [];
    for (const pull of pulls) {
      let status: PolicyStatus;
      try {
        status = policyStatus(await policyFacts(github, repository, pull, owners));
      } catch (error) {
        console.error(`#${String(pull.number)}: ${String(error)}`);
        ok = false;
        status = unreadable();
      }
      verdicts.push({ number: pull.number, status });
    }
    const numbers = verdicts.map(({ number }) => number).sort((a, b) => a - b);
    const where = `${numbers.map((number) => `#${String(number)}`).join(', ')} (${sha.slice(0, 7)})`;
    const status = sharedStatus(verdicts);
    try {
      console.log(`${where}: ${status.state}, ${status.description}`);
      await report(github, { sha, where }, status, dryRun);
    } catch (error) {
      console.error(`${where}: ${String(error)}`);
      ok = false;
    }
  }
  return ok;
}
