/**
 * Checking main after the merge gate's round. A merge by the gate's own token
 * starts no other workflows, so CI's push run never checks main after a booth
 * merges on its own, and a booth-only pull request runs only its folder's
 * check (docs/adr/0053-square-only-check.md). Without this, a booth that
 * breaks main for everyone else (a loader the tests never ran, a spot a smoke
 * test thought was free) goes unseen until the next unrelated pull request
 * fails.
 *
 * It asks by commit, not by time: has a full CI run checked the commit main
 * points at now? A run from a push or a dispatch is a full check of main; a
 * pull request's run is not, even from a fork's branch called main, since a
 * booth-only one checks just its folder. A run cancelled or skipped before it
 * ran checked nothing, but a queued or running one will, so it isn't asked
 * for twice. Reading GitHub each round, rather than remembering, retries a
 * dispatch that failed.
 */
import { get, type GitHub } from './merge-gate-github.ts';

/** The events whose CI run is the full check of main (ci.yml's Check step). */
const FULL_CHECK = new Set(['push', 'workflow_dispatch']);
/** How a run ends without having checked anything. */
const NEVER_RAN = new Set<string | null>(['cancelled', 'skipped']);

interface Run {
  event: string;
  status: string;
  conclusion: string | null;
}

/** Whether a CI run has checked, or is checking, main's code in full. */
const checksMain = (run: Run) =>
  FULL_CHECK.has(run.event) && !(run.status === 'completed' && NEVER_RAN.has(run.conclusion));

/** Asks CI to check main when no full CI run has checked the commit it points at. */
export async function checkMainIfBehind(
  github: GitHub,
  { dryRun }: { dryRun: boolean },
): Promise<void> {
  const ci = 'actions/workflows/ci.yml';
  const head = (await get<{ object: { sha: string } }>(github, 'git/ref/heads/main')).object.sha;
  const runs = await get<{ workflow_runs: Run[] }>(
    github,
    `${ci}/runs?head_sha=${head}&per_page=20`,
  );
  if (runs.workflow_runs.some(checksMain)) return;
  const at = head.slice(0, 7);
  if (dryRun) {
    console.log(`would ask CI to check main at ${at}`);
    return;
  }
  await github.call('POST', `${ci}/dispatches`, { ref: 'main' });
  console.log(`asked CI to check main at ${at}`);
}
