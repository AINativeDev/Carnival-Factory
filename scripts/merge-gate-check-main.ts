/**
 * Checking main after the merge gate's round. A merge by the gate's own token
 * starts no other workflows, so CI's push run never checks main after a booth
 * merges on its own, and a booth-only pull request runs only its folder's
 * check (docs/adr/0053-square-only-check.md). Without this, a booth that
 * breaks main for everyone else (a loader the tests never ran, a spot a smoke
 * test thought was free) goes unseen until the next unrelated pull request
 * fails. Like publishing the map, it reads GitHub rather than remembering, so
 * a dispatch that failed is retried on the next round.
 */
import { get, names, type GitHub } from './merge-gate-github.ts';
import { closedSince } from './merge-gate-requests.ts';

/**
 * Asks CI to check main when this round merged a booth, or a booth was
 * auto-merged after CI last started on main.
 */
export async function checkMainIfBehind(
  github: GitHub,
  { merged, dryRun }: { merged: boolean; dryRun: boolean },
): Promise<void> {
  const ci = 'actions/workflows/ci.yml';
  type Runs = { workflow_runs: { created_at: string }[] };
  const runs = await get<Runs>(github, `${ci}/runs?branch=main&per_page=1`);
  const lastChecked = new Date(runs.workflow_runs[0]?.created_at ?? 0).getTime();
  const behind =
    merged ||
    (await closedSince(github, lastChecked)).some(
      (pull) =>
        pull.merged_at &&
        names(pull.labels).includes('auto-merged') &&
        new Date(pull.merged_at).getTime() > lastChecked,
    );
  if (!behind) return;
  if (dryRun) {
    console.log('would ask CI to check main');
    return;
  }
  await github.call('POST', `${ci}/dispatches`, { ref: 'main' });
  console.log('asked CI to check main');
}
