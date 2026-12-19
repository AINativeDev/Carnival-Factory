/**
 * Publishing the map after the merge gate's round, when an auto-merge or a
 * hold is newer than the last successful Pages run.
 */
import { get, getAll, names, type GitHub, type Label } from './merge-gate-github.ts';
import { closedSince } from './merge-gate-requests.ts';
import { latestFullCi, passedFullCi, type CiRun } from './pages-state.ts';

/** Whether needs-human was last put on a pull request after `since`. */
async function labelledSince(github: GitHub, number: number, since: number): Promise<boolean> {
  type Event = { event: string; label?: Label; created_at: string };
  const events = await getAll<Event>(github, `issues/${String(number)}/events`);
  const last = events
    .filter((e) => e.event === 'labeled' && e.label?.name === 'needs-human')
    .at(-1);
  return !!last && new Date(last.created_at).getTime() > since;
}

/**
 * Whether full CI passed on main's commit after `since`. The deploy publishes
 * main only once it has (docs/adr/0100-the-map-publishes-after-full-ci.md),
 * so one dispatched at a merge leaves the map waiting; and the CI run the
 * gate asks for starts no deploy when it ends, since a run its token started
 * starts no workflows. The newest full run decides, as it does for the
 * deploy; one that ended by `since` was there for that deploy to read.
 */
async function passedSince(github: GitHub, since: number): Promise<boolean> {
  type Runs = { workflow_runs: (CiRun & { updated_at: string })[] };
  const head = (await get<{ object: { sha: string } }>(github, 'git/ref/heads/main')).object.sha;
  const ci = `actions/workflows/ci.yml/runs?head_sha=${head}&per_page=20`;
  const latest = latestFullCi((await get<Runs>(github, ci)).workflow_runs, head);
  if (!latest || !passedFullCi([latest], head)) return false;
  return new Date(latest.updated_at).getTime() > since;
}

/**
 * Publishes the map if an auto-merge, or needs-human going on a pull request
 * (which moves its booth's construction site to "Waiting for a maintainer"),
 * is newer than the last successful Pages run, or full CI passed on main since
 * that run. A merge or a label by this workflow's token starts no other
 * workflows, so this is how the map updates.
 * Both are read from GitHub rather than remembered, so every run retries a
 * dispatch that failed or was skipped while a deploy was already running.
 * `merged` says this round merged a booth, and `held` are the pull requests
 * it saw with needs-human. A held pull request whose history GitHub fails to
 * give is logged and skipped, so the others still publish the map; it returns
 * false then, so the round's failure shows.
 */
export async function publishIfBehind(
  github: GitHub,
  { merged, held, dryRun }: { merged: boolean; held: ReadonlySet<number>; dryRun: boolean },
): Promise<boolean> {
  type Runs = { workflow_runs: { created_at: string }[] };
  const pages = 'actions/workflows/pages.yml';
  const done = await get<Runs>(github, `${pages}/runs?status=success&per_page=1`);
  const lastPublished = new Date(done.workflow_runs[0]?.created_at ?? 0).getTime();
  const running = await get<Runs>(github, `${pages}/runs?status=in_progress&per_page=1`);
  const behind = (await closedSince(github, lastPublished)).some(
    (pull) =>
      pull.merged_at &&
      names(pull.labels).includes('auto-merged') &&
      new Date(pull.merged_at).getTime() > lastPublished,
  );
  if (running.workflow_runs.length > 0) return true;
  let stale = behind || merged;
  let ok = true;
  for (const number of held) {
    if (stale) break;
    try {
      stale = await labelledSince(github, number, lastPublished);
    } catch (error) {
      console.error(`#${String(number)}: ${String(error)}`);
      ok = false;
    }
  }
  // Read last, and only when nothing else says to publish: a failure to read
  // main's CI must not stop a publish a merge or a hold already calls for.
  stale ||= await passedSince(github, lastPublished);
  if (!stale) return ok;
  if (dryRun) console.log('would publish the map');
  else {
    await github.call('POST', `${pages}/dispatches`, { ref: 'main' });
    console.log('published the map');
  }
  return ok;
}
