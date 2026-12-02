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

/** What `advance` asks of GitHub: one read, the request's progress comment if any, and one write. */
export interface GitHubCalls {
  get(path: string): unknown;
  /** The progress comment GitHub Actions' bot left on the issue, from every page of its thread. */
  progressComment(issue: number): { id: number; body: string } | undefined;
  write(method: 'POST' | 'PATCH', path: string, body: string): void;
}

interface User {
  login: string;
  id: number;
  type: string;
}

const NOTHING = 'Not a booth or level request with the factory: nothing to say.';

/**
 * Moves a request's progress comment on, and says what it did. `issue` is a
 * request just handed over; `pull` a pull request just opened, which speaks
 * for a request only when the factory opened it and it names one, as the
 * ownership check reads it.
 */
export function advance(
  github: GitHubCalls,
  what: 'issue' | 'pull',
  number: number,
  repository: string,
  guide: string,
): string {
  let issueNumber: number | undefined = number;
  if (what === 'pull') {
    const opened = github.get(`repos/${repository}/pulls/${String(number)}`) as {
      user: User;
      body: string | null;
    };
    const { login, id, type } = opened.user;
    issueNumber = isFactory({ login, id, isBot: type === 'Bot' })
      ? linkedIssue(opened.body ?? '', repository)
      : undefined;
  }
  if (issueNumber === undefined) return NOTHING;
  const issue = github.get(`repos/${repository}/issues/${String(issueNumber)}`) as {
    state: string;
    labels: { name: string }[];
    pull_request?: unknown;
  };
  const kind = issue.pull_request
    ? undefined
    : progressStep({
        number: issueNumber,
        state: issue.state,
        labels: issue.labels.map((l) => l.name),
      });
  if (!kind) return NOTHING;
  const pull = what === 'pull' ? number : undefined;
  const mine = github.progressComment(issueNumber);
  const body = nextComment(mine?.body, progressComment(kind, pull, guide));
  if (body === undefined)
    return `#${String(issueNumber)}: the comment already says as much or more`;
  if (mine) github.write('PATCH', `repos/${repository}/issues/comments/${String(mine.id)}`, body);
  else github.write('POST', `repos/${repository}/issues/${String(issueNumber)}/comments`, body);
  return `#${String(issueNumber)}: ${pull === undefined ? 'being built' : 'built'}`;
}

/* v8 ignore start -- the command line: GitHub, through gh */
if (process.argv[1]?.endsWith('request-progress.ts')) {
  const [what, given = ''] = process.argv.slice(2);
  const { GITHUB_REPOSITORY: repository = '', GITHUB_SERVER_URL: server = 'https://github.com' } =
    process.env;
  if ((what !== 'issue' && what !== 'pull') || !/^\d+$/.test(given) || !repository)
    throw new Error('Usage: request-progress.ts issue|pull <number>, with GITHUB_REPOSITORY set');
  const gh = (...args: string[]) => execFileSync('gh', ['api', ...args], { encoding: 'utf8' });
  const calls: GitHubCalls = {
    get: (path) => JSON.parse(gh(path)) as unknown,
    progressComment: (issue) =>
      gh(
        '--paginate',
        `repos/${repository}/issues/${String(issue)}/comments`,
        '--jq',
        `.[] | select(.user.id == ${String(ACTIONS_BOT)}) | select(.body | startswith("${PROGRESS_MARKER}")) | {id, body}`,
      )
        .split('\n')
        .filter(Boolean)
        .map((line) => JSON.parse(line) as { id: number; body: string })
        .at(0),
    write: (method, path, body) => {
      gh('-X', method, path, '-f', `body=${body}`);
    },
  };
  const guide = `${server}/${repository}/blob/main/docs/how-it-works.md`;
  console.log(advance(calls, what, Number(given), repository, guide));
}
/* v8 ignore stop */
