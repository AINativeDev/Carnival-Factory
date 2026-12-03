/**
 * How an assessor reads a request (docs/adr/0082-assessed-by-consensus.md):
 * the issue and the part of its thread that belongs to the request, with the
 * fingerprint of exactly that. The assessor hands the fingerprint back when it
 * votes (scripts/assessment-cast.ts), so its vote counts for the text it read
 * and for nothing the request became while it was reading.
 *
 * Run as `node scripts/assessment-read.ts <issue number>`.
 */
import { execFileSync } from 'node:child_process';
import {
  answered,
  kindOf,
  readRequest,
  requestFingerprint,
  type RequestIssue,
} from './assessment-request.ts';

/**
 * What an assessor is shown of a request. Other people's comments are left
 * out: they are no part of it. `waitingForAuthor` says the factory asked
 * something and the author has changed nothing since.
 */
export function briefing(number: number, issue: RequestIssue) {
  return {
    request: requestFingerprint(issue),
    number,
    kind: kindOf(issue.labels) ?? 'not a booth or level request',
    state: issue.state,
    labels: issue.labels,
    author: issue.author.toLowerCase(),
    title: issue.title,
    body: issue.body ?? '',
    thread: issue.thread.map(({ by, body }) => ({ by, body })),
    waitingForAuthor: issue.labels.includes('needs-info') && !answered(issue),
  };
}

/* v8 ignore start -- the command line: GitHub, through gh */
if (process.argv[1]?.endsWith('assessment-read.ts')) {
  const number = process.argv[2] ?? '';
  if (!/^\d+$/.test(number)) throw new Error('Usage: assessment-read.ts <issue number>');
  // gh fills {owner} and {repo} from the checkout this runs in.
  const get = (path: string) =>
    JSON.parse(
      execFileSync('gh', ['api', `repos/{owner}/{repo}/${path}`], { encoding: 'utf8' }),
    ) as unknown;
  console.log(JSON.stringify(briefing(Number(number), readRequest(get, Number(number))), null, 2));
}
/* v8 ignore stop */
