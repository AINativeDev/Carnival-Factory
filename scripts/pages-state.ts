/**
 * What the deploy may trust of the gh-pages branch it builds on
 * (docs/adr/0079-the-deploy-trusts-only-its-own-state.md). The branch holds
 * the published site between runs, previews and older assets included, and
 * every run publishes it as a whole, so anything left on it goes live. It is
 * the deploy's own working state, and only that: these say whether it is still
 * as the deploy left it, and which lines of its list of kept assets to believe.
 *
 *   node scripts/pages-state.ts trust <sha of site's HEAD, or nothing>
 *   node scripts/pages-state.ts kept <today> < assets-kept.txt
 *
 * `trust` asks GitHub, through gh, who last pushed gh-pages, and prints
 * `trusted` or `untrusted`; `kept` prints the list's lines to keep.
 */
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { ACTIONS_BOT } from './ticket-edits.ts';

/** One entry of a branch's activity, as GitHub records it: who pushed, not who a commit says wrote it. */
export interface Push {
  activity_type: string;
  after: string;
  actor: { id: number } | null;
}

/**
 * Whether gh-pages is as this workflow left it: the commit checked out is the
 * one its latest push put there, and GitHub Actions' bot, by numeric id, made
 * that push, plainly. A branch that isn't there yet (`head` empty) has nothing
 * to distrust.
 */
export function trustedState(latest: Push | undefined, head: string): boolean {
  if (!head) return true;
  if (!latest) return false;
  const plain = latest.activity_type === 'push' || latest.activity_type === 'branch_creation';
  return plain && latest.after === head && latest.actor?.id === ACTIONS_BOT;
}

/**
 * The lines of the kept-assets list to believe: a date no later than `today`
 * and one plain file name. The deploy keeps a build's assets for a week after
 * a newer build, so open tabs still load them; a line dated ahead would keep
 * its file for ever, and a name with a path in it isn't an asset's.
 */
export function keptAssets(list: string, today: string): string {
  return list
    .split('\n')
    .filter((line) => {
      const [, date = ''] = /^(\d{4}-\d{2}-\d{2}) [\w.-]+$/.exec(line) ?? [];
      return date !== '' && date <= today;
    })
    .map((line) => `${line}\n`)
    .join('');
}

/* v8 ignore start -- the command line: GitHub, through gh, and standard input */
if (process.argv[1]?.endsWith('pages-state.ts')) {
  const [command, argument = ''] = process.argv.slice(2);
  if (command === 'trust') {
    const [latest] = JSON.parse(
      execFileSync(
        'gh',
        ['api', 'repos/{owner}/{repo}/activity?ref=refs/heads/gh-pages&per_page=1'],
        { encoding: 'utf8' },
      ),
    ) as Push[];
    console.log(trustedState(latest, argument) ? 'trusted' : 'untrusted');
  } else if (command === 'kept' && /^\d{4}-\d{2}-\d{2}$/.test(argument)) {
    process.stdout.write(keptAssets(readFileSync(0, 'utf8'), argument));
  } else {
    throw new Error('Usage: pages-state.ts trust [<sha>] | kept <YYYY-MM-DD> < assets-kept.txt');
  }
}
/* v8 ignore stop */
