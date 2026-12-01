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
 *   RUN_ID=… RUN_URL=… node scripts/main-broken.ts > issue.md
 *
 * asks GitHub, through gh, for the run's jobs.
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
      const failed = (job.steps ?? []).filter((step) => step.conclusion === 'failure');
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

/* v8 ignore start -- the command line: GitHub, through gh */
if (process.argv[1]?.endsWith('main-broken.ts')) {
  const { RUN_ID, RUN_URL } = process.env;
  if (!RUN_ID || !/^\d+$/.test(RUN_ID) || !RUN_URL)
    throw new Error('RUN_ID (a number) and RUN_URL must be set');
  const jobs = JSON.parse(
    execFileSync(
      'gh',
      ['api', `repos/{owner}/{repo}/actions/runs/${RUN_ID}/jobs`, '--jq', '.jobs'],
      { encoding: 'utf8' },
    ),
  ) as Job[];
  process.stdout.write(brokenBody(RUN_URL, jobs));
}
/* v8 ignore stop */
