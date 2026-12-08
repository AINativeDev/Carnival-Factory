/**
 * Claude Code Stop hook: before an agent says it is done, runs the checks that
 * need the whole project (types, unused code, the tests) and, if one fails,
 * sends the agent back to fix it (exit 2). The second time in a row it lets the
 * agent stop, so a check it can't fix can't trap it; CI still holds the line.
 * A turn that changed nothing but the run's own files ends at once: a factory
 * run that only read a request needn't install packages to stop.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { installDrift, installFeedback, parseLockfile } from './install-drift.ts';
import type { Ran, Runner } from './checks-for-file.ts';

export const PROJECT_CHECKS: [string, string[]][] = [
  ['Types', ['tsc', '--noEmit']],
  ['Unused code (Knip)', ['knip']],
  ['Tests', ['vitest', 'run']],
];

/**
 * What a factory run writes for itself, never the project: its inputs, its result, its scratch space.
 * A folder may stand as a symlink, which git prints without the trailing slash.
 */
const RUN_FILES = /^(?:\.cloud-launch(?:\/|$)|launch-result\.json$|\.local(?:\/|$))/;

/**
 * Asks for every untracked file whatever the user's `status.showUntrackedFiles`, since
 * `no` would hide a new project file and let the turn skip its checks.
 */
const STATUS = ['status', '--porcelain', '--untracked-files=all'];

/**
 * A rename's two ends, each a quoted path or one with no ASCII space, since git quotes any
 * path with one. Not `\S`: an unquoted name may hold other Unicode spaces, such as U+00A0
 * under `core.quotePath=false`. A rename line that isn't this counts as a change.
 */
const RENAME = /^("(?:[^"\\]|\\.)*"|[^ ]+) -> ("(?:[^"\\]|\\.)*"|[^ ]+)$/;

/**
 * Whether `git status --porcelain` shows a change beyond the run's own files.
 * A status that failed counts as a change, so the checks still run when git can't say.
 */
export function changesTheProject(status: Ran): boolean {
  if (status.status !== 0) return true;
  return status.stdout
    .split('\n')
    .filter((line) => line.trim())
    .some((line) => {
      // A rename or copy reads `old -> new`, and both ends must be the run's own. A ` -> `
      // inside quotes is part of a name, not the arrow.
      const paths = /[RC]/.test(line.slice(0, 2))
        ? (line.slice(3).match(RENAME)?.slice(1) ?? [line])
        : [line.slice(3)];
      // Git quotes a path with spaces or unusual characters, so look inside the quotes.
      return paths.some((path) => !RUN_FILES.test(path.replace(/^"(.*)"$/, '$1')));
    });
}

/** The squares a working tree changes, from `git status --porcelain`. */
export function touchedSquares(porcelain: string): string[] {
  const folders = new Set<string>();
  for (const line of porcelain.split('\n')) {
    // A rename reads `old -> new`, and the new path is the one in the tree.
    // Stryker disable next-line Regex: a leading `.*` matches from the start anyway, so the anchor changes nothing.
    const path = line.slice(3).replace(/^.* -> /, '');
    const square = path.match(
      /^carnival\/(?:booths|attractions)\/[^/]+|^carnival\/levels\/[^/]+\/squares\/[^/]+/,
    );
    if (square) folders.add(square[0]);
  }
  return [...folders].sort();
}

/**
 * Why the agent isn't done yet, or undefined when every project check passes
 * and every square it changed meets the craft conventions (docs/adr/0029).
 */
export function turnFeedback(
  alreadyBlocked: boolean,
  run: Runner,
  installProblem?: string,
): string | undefined {
  if (alreadyBlocked) return undefined;
  const status = run('git', STATUS);
  if (!changesTheProject(status)) return undefined;
  // A stale install fails the checks for reasons that aren't the code's: say that alone.
  if (installProblem) return installProblem;
  const failures = PROJECT_CHECKS.flatMap(([name, args]) => {
    const ran = run('npx', args);
    const output = `${ran.stdout}${ran.stderr}`.trim().slice(-4000);
    return ran.status === 0 ? [] : [`${name}:\n${output}`];
  });
  const squares = touchedSquares(status.stdout);
  if (squares.length) {
    const craft = run('node', ['scripts/craft/check-square.ts', ...squares]);
    if (craft.status !== 0)
      failures.push(`Craft of the squares you changed:\n${craft.stdout.trim()}`);
  }
  return failures.length
    ? `Not done yet: these project checks fail.\n\n${failures.join('\n\n')}`
    : undefined;
}

/* v8 ignore start -- the hook's entry point, run by Claude Code */
if (process.argv[1]?.endsWith('check-turn.ts')) {
  const input = JSON.parse(await new Response(process.stdin as never).text());
  const root = process.env.CLAUDE_PROJECT_DIR ?? process.cwd();
  const run: Runner = (command, args) => spawnSync(command, args, { cwd: root, encoding: 'utf8' });
  const lockfile = (path: string) =>
    parseLockfile(
      existsSync(join(root, path)) ? readFileSync(join(root, path), 'utf8') : undefined,
    );
  const wanted = lockfile('package-lock.json');
  const drift = wanted ? installDrift(wanted, lockfile('node_modules/.package-lock.json')) : [];
  const problem = turnFeedback(Boolean(input.stop_hook_active), run, installFeedback(drift));
  if (problem) {
    console.error(problem);
    process.exit(2);
  }
}
/* v8 ignore stop */
