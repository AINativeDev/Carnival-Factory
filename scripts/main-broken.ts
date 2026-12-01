/**
 * The ticket the main guard files when CI fails on main
 * (docs/adr/0076-main-broken-ticket.md): which jobs and steps failed, and the
 * run. A booth that merged on its own checks only its folder (ADR 0053), so it
 * can break main for everyone else; this hands the fix to the factory before
 * other pull requests start failing. The factory builds the fix from it, as
 * from any maintainer's issue, so the text is the spec for that fix: only our
 * own workflow's job and step names and the run's link, never a commit
 * message, a pull request's title or a log line a participant could shape.
 *
 *   node scripts/main-broken.ts decide >> "$GITHUB_ENV"
 *   node scripts/main-broken.ts body > issue.md
 *
 * `decide` reads, through gh, the CI runs of the commit main points at now and
 * says what to do (`GUARD_STEP`, with the deciding run's id and link); `body`
 * writes the ticket for that run. Neither needs the packages installed, so a
 * main whose packages can't install still gets its ticket.
 */
import { execFileSync } from 'node:child_process';
import { codeSpan } from './mutation-debt.ts';

/** The issue's title, the same each time, so a later run finds and updates it. */
export const BROKEN_TITLE = 'Main is broken: CI fails on main';

/** One job of the CI run, as GitHub lists it. */
export interface Job {
  name: string;
  conclusion: string | null;
  steps?: readonly { name: string; conclusion: string | null }[];
}

/** One line per job that didn't pass: its failed steps, or how it ended. */
function failures(jobs: readonly Job[]): string[] {
  return jobs
    .filter((job) => job.conclusion !== 'success' && job.conclusion !== 'skipped')
    .map((job) => {
      const failed = job.steps?.filter((step) => step.conclusion === 'failure') ?? [];
      return failed.length
        ? `- ${codeSpan(job.name)}: ${failed.map((step) => codeSpan(step.name)).join(', ')}`
        : `- ${codeSpan(job.name)} (${job.conclusion ?? 'unfinished'})`;
    });
}

/**
 * The issue's body. Its only changing part is the run's link, which the
 * handoff ignores when it compares bodies (`sameWork`), so the same steps
 * failing again is the same work, and the factory isn't restarted for it.
 */
export function brokenBody(runUrl: string, jobs: readonly Job[]): string {
  const lines = failures(jobs);
  return [
    'CI fails on `main`. A booth that merged on its own checks only its folder, so it can break the full check for everyone else; or another change did.',
    '',
    '**Failing:**',
    ...(lines.length ? lines : ['- see the run']),
    '',
    `**The run:** ${runUrl}`,
    '',
    '**What to do:**',
    '- Reproduce it on `main` with the failing step (`npm run check`, or `npm run smoke` for the browser tests).',
    '- Fix the cause in the smallest change, and add the test that would have caught it, so it stays fixed for every booth to come.',
    "- If a participant's own booth is at fault, never rewrite it: say on this issue which booth and why, and stop, so a maintainer can close it with the kill switch or ask its owner.",
    '',
  ].join('\n');
}

/** One CI run of main's commit, as GitHub lists it, with its latest attempt's result. */
export interface CiRun {
  id: number;
  event: string;
  status: string;
  conclusion: string | null;
  html_url: string;
  created_at: string;
}

/**
 * What the guard does about main, from the CI runs of the commit it points at
 * now, read afresh each time rather than from the event that woke it: a run
 * that finished late, or an older result of the same commit, can't undo a
 * newer one. Only a push's or a dispatch's run is a full check of main; while
 * one is still going it waits; otherwise the newest one that passed or failed
 * decides, past any cancelled, skipped or never started since.
 */
export function guardStep(runs: readonly CiRun[]): {
  step: 'file' | 'close' | 'nothing';
  run?: CiRun;
} {
  const full = runs.filter((run) => run.event === 'push' || run.event === 'workflow_dispatch');
  if (full.some((run) => run.status !== 'completed')) return { step: 'nothing' };
  // A run cancelled, skipped or that never started checked nothing, so the
  // newest run that did decides, and running out of time is failing.
  const failed = (run: CiRun) => run.conclusion === 'failure' || run.conclusion === 'timed_out';
  const decided = full.filter((run) => failed(run) || run.conclusion === 'success');
  const run = [...decided].sort((a, b) => b.created_at.localeCompare(a.created_at)).at(0);
  if (!run) return { step: 'nothing' };
  return { step: failed(run) ? 'file' : 'close', run };
}

/* v8 ignore start -- the command line: GitHub, through gh */
if (process.argv[1]?.endsWith('main-broken.ts')) {
  const gh = (...args: string[]) => execFileSync('gh', args, { encoding: 'utf8' });
  if (process.argv[2] === 'decide') {
    const head = gh('api', 'repos/{owner}/{repo}/git/ref/heads/main', '--jq', '.object.sha').trim();
    const runs = JSON.parse(
      gh(
        'api',
        `repos/{owner}/{repo}/actions/workflows/ci.yml/runs?head_sha=${head}&per_page=30`,
        '--jq',
        '.workflow_runs',
      ),
    ) as CiRun[];
    const { step, run } = guardStep(runs);
    process.stdout.write(
      `GUARD_STEP=${step}\nGUARD_RUN_ID=${String(run?.id ?? '')}\nGUARD_RUN_URL=${run?.html_url ?? ''}\n`,
    );
  } else {
    const { GUARD_RUN_ID, GUARD_RUN_URL } = process.env;
    if (!GUARD_RUN_ID || !/^\d+$/.test(GUARD_RUN_ID) || !GUARD_RUN_URL)
      throw new Error('GUARD_RUN_ID (a number) and GUARD_RUN_URL must be set');
    const jobs = JSON.parse(
      gh('api', `repos/{owner}/{repo}/actions/runs/${GUARD_RUN_ID}/jobs`, '--jq', '.jobs'),
    ) as Job[];
    process.stdout.write(brokenBody(GUARD_RUN_URL, jobs));
  }
}
/* v8 ignore stop */
