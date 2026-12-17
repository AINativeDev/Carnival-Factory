/**
 * One round of the merge policy's reporter (docs/specs/merge-policy.md): for
 * every open pull request, gather the facts, decide with `policyStatus`, and
 * post the commit status on its head commit when it changed. It writes
 * nothing else: no label, no comment, no merge and no deploy.
 */
import { getAll, type GitHub } from './merge-gate-github.ts';
import { policyFacts, type PolicyPull } from './merge-policy-facts.ts';
import { CONTEXT, policyStatus, type PolicyStatus } from './merge-policy.ts';
import { ACTIONS_BOT } from './ticket-edits.ts';

/** A commit status as the API gives it, as much as telling ours apart reads. */
interface Posted {
  context: string;
  state: string;
  description: string | null;
  created_at: string;
  creator: { id: number } | null;
}

/**
 * Posts `status` on `pull`'s head commit, unless the latest one of that name
 * by GitHub Actions' bot already says the same: a commit keeps every status
 * it was ever given, and GitHub stops taking more after a thousand.
 */
async function report(github: GitHub, pull: PolicyPull, status: PolicyStatus, dryRun: boolean) {
  const sha = pull.head.sha;
  const posted = await getAll<Posted>(github, `commits/${sha}/statuses`);
  const latest = posted
    .filter((one) => one.context === CONTEXT && one.creator?.id === ACTIONS_BOT)
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .at(0);
  const where = `#${String(pull.number)} (${sha.slice(0, 7)})`;
  console.log(`${where}: ${status.state}, ${status.description}`);
  if (latest?.state === status.state && latest.description === status.description) return;
  if (dryRun) {
    console.log(`${where}: would post it`);
    return;
  }
  await github.call('POST', `statuses/${sha}`, { context: CONTEXT, ...status });
}

/**
 * Reports on every open pull request in `repository`, forks' included.
 * Returns false when any of them failed; the others are still reported on.
 */
export async function reportMergePolicy(
  github: GitHub,
  options: { repository: string; owners: readonly string[]; dryRun: boolean },
): Promise<boolean> {
  const { repository, owners, dryRun } = options;
  let ok = true;
  for (const pull of await getAll<PolicyPull>(github, 'pulls?state=open')) {
    try {
      const facts = await policyFacts(github, repository, pull, owners);
      await report(github, pull, policyStatus(facts), dryRun);
    } catch (error) {
      console.error(`#${String(pull.number)}: ${String(error)}`);
      ok = false;
    }
  }
  return ok;
}
