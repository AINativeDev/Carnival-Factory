/**
 * The one comment that tells a requester how far their booth or level is
 * (docs/adr/0080-builders-with-less-access.md): "being built" when the request
 * is handed to the factory, then "built" with its pull request, in the same
 * comment. A workflow posts it from main's own code, with fixed words, so the
 * agents that build need no access to issues, and nothing a participant wrote
 * is ever repeated in it.
 *
 *   node scripts/request-progress.ts issue <number>
 *   node scripts/request-progress.ts pull <number>
 *
 * `issue` is for a request just handed over; `pull` for the factory's pull
 * request just opened, which names its request in its description.
 */
import { execFileSync } from 'node:child_process';
import { isFactory, linkedIssue } from './ownership.ts';
import { ACTIONS_BOT } from './ticket-edits.ts';

/** What marks the comment as this script's, so a later step updates it instead of adding one. */
export const PROGRESS_MARKER = '<!-- request-progress -->';

/** What a request is for. */
type Kind = 'booth' | 'level';

export interface Progress {
  issue: { number: number; state: string; labels: readonly string[] };
}

/**
 * Which kind of request an issue is, when it's one to comment on: open, with
 * the factory (`tessl`), and a booth request or a level request, not both.
 */
export function progressStep(issue: Progress['issue']): Kind | undefined {
  if (issue.state !== 'open' || !issue.labels.includes('tessl')) return undefined;
  const booth = issue.labels.includes('booth-request');
  const level = issue.labels.includes('level-request');
  if (booth === level) return undefined;
  return booth ? 'booth' : 'level';
}

/** The comment's words: being built, or built with its pull request. A level waits for a maintainer. */
export function progressComment(kind: Kind, pull: number | undefined, guide: string): string {
  const how = `[How your request is built](${guide}) explains each step.`;
  if (pull === undefined)
    return `${PROGRESS_MARKER}\nThe factory is building your ${kind} now. This comment updates when its pull request opens. ${how}`;
  const next =
    kind === 'booth'
      ? 'and it merges on its own once every check passes'
      : 'and a maintainer merges it';
  return `${PROGRESS_MARKER}\nYour ${kind} is built: #${String(pull)} is being checked now, ${next}. A preview link appears on that pull request. ${how}`;
}

/**
 * What to write, given the comment already on the request, if any: nothing
 * when it already says this, and nothing that would move it back from built
 * to being built, as a label event that arrives again would.
 */
export function nextComment(existing: string | undefined, wanted: string): string | undefined {
  if (existing === wanted) return undefined;
  const built = (body: string) => body.includes(' is built: #');
  if (existing !== undefined && built(existing) && !built(wanted)) return undefined;
  return wanted;
}

/* v8 ignore start -- the command line: GitHub, through gh */
if (process.argv[1]?.endsWith('request-progress.ts')) {
  const [what, given = ''] = process.argv.slice(2);
  const { GITHUB_REPOSITORY: repository = '', GITHUB_SERVER_URL: server = 'https://github.com' } =
    process.env;
  if ((what !== 'issue' && what !== 'pull') || !/^\d+$/.test(given) || !repository)
    throw new Error('Usage: request-progress.ts issue|pull <number>, with GITHUB_REPOSITORY set');
  const gh = (...args: string[]): unknown =>
    JSON.parse(execFileSync('gh', ['api', ...args], { encoding: 'utf8' }));
  type User = { login: string; id: number; type: string };
  type Issue = {
    number: number;
    state: string;
    labels: { name: string }[];
    pull_request?: unknown;
  };
  let pull: number | undefined;
  let issueNumber: number | undefined = Number(given);
  if (what === 'pull') {
    const opened = gh(`repos/${repository}/pulls/${given}`) as { user: User; body: string | null };
    const { login, id, type } = opened.user;
    // Only the factory's own pull request speaks for a request, as the ownership check reads it.
    issueNumber = isFactory({ login, id, isBot: type === 'Bot' })
      ? linkedIssue(opened.body ?? '', repository)
      : undefined;
    pull = Number(given);
  }
  const issue = issueNumber
    ? (gh(`repos/${repository}/issues/${String(issueNumber)}`) as Issue)
    : undefined;
  const kind =
    issue && !issue.pull_request
      ? progressStep({ ...issue, labels: issue.labels.map((label) => label.name) })
      : undefined;
  if (!issue || !kind) {
    console.log('Not a booth or level request with the factory: nothing to say.');
  } else {
    const guide = `${server}/${repository}/blob/main/docs/how-it-works.md`;
    const body = progressComment(kind, pull, guide);
    const path = `repos/${repository}/issues/${String(issue.number)}/comments`;
    // Every page of the thread, filtered by GitHub's own bot id, one match a line.
    const mine = execFileSync(
      'gh',
      [
        'api',
        '--paginate',
        path,
        '--jq',
        `.[] | select(.user.id == ${String(ACTIONS_BOT)}) | select(.body | startswith("${PROGRESS_MARKER}")) | {id, body}`,
      ],
      { encoding: 'utf8' },
    )
      .split('\n')
      .filter(Boolean)
      .map((line) => JSON.parse(line) as { id: number; body: string })
      .at(0);
    const write = nextComment(mine?.body, body);
    if (write === undefined) {
      console.log(`#${String(issue.number)}: the comment already says as much or more.`);
      process.exit(0);
    }
    if (mine)
      gh(
        '-X',
        'PATCH',
        `repos/${repository}/issues/comments/${String(mine.id)}`,
        '-f',
        `body=${write}`,
      );
    else gh('-X', 'POST', path, '-f', `body=${write}`);
    console.log(`#${String(issue.number)}: ${pull === undefined ? 'being built' : 'built'}`);
  }
}
/* v8 ignore stop */
