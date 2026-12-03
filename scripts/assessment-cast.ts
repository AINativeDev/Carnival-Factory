/**
 * How an assessor hands in its vote on a request
 * (docs/adr/0082-assessed-by-consensus.md). The assessor decides; this script
 * does the rest, so the model never writes what must be exact: it checks the
 * request still reads as it did when the assessor read it, signs the vote with the key only
 * this assessor's environment holds, and pushes the two files on a branch of
 * their own, `assess/<issue>/<assessor>-<time>`, which wakes the workflow that
 * settles the request (scripts/assessment-apply.ts).
 *
 * Run as `node scripts/assessment-cast.ts <issue number> <request fingerprint>
 * < decision.json`, in an assessor's environment, which sets ASSESSOR and
 * ASSESSOR_KEY. The fingerprint is the one scripts/assessment-read.ts printed
 * when the assessor read the request. The decision comes on standard input,
 * never as a path, so the script opens no file a caller names.
 */
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { decisionReply } from './assessment-consensus.ts';
import {
  kindOf,
  readRequest,
  requestFingerprint,
  type RequestIssue,
} from './assessment-request.ts';
import { castVote, publicKeyOf, readVote, type Vote } from './assessment-vote.ts';

/** The parts of a vote that are the assessor's to choose; the script fills in the rest. */
const DECIDED = ['verdict', 'ask', 'what', 'proposal', 'options', 'reason', 'instead'] as const;

const UNSOUND =
  'That decision is not one the factory can apply. Give {"verdict": "accept"}, or {"verdict": "decline", "reason"} with an optional "instead", or {"verdict": "needs-info"} with "ask": "proposal" and "what" and "proposal", "ask": "question" and two or three "options", or "ask": "booth-first". Keep "what" to 160 characters, "reason" and "instead" to 300, "proposal" to 700 and each option to 200.';

/** What a vote is cast on: the issue as it reads now, and the fingerprint the assessor read it by. */
export interface Assessed {
  number: number;
  issue: RequestIssue;
  /** The `request` that scripts/assessment-read.ts printed when the assessor read the issue. */
  read: string;
}

/**
 * The signed vote an assessor's decision makes, or the words that say why it
 * makes none. Only what the assessor may choose is taken from the decision:
 * the issue, the assessor and the time are this script's, and the fingerprint
 * is the one the assessor read the request by, so a request that changed
 * while it was being read gets no vote on what nobody assessed.
 */
export function ballot(
  decision: string,
  { number, issue, read }: Assessed,
  assessor: string,
  secret: string,
  now: Date,
): { vote: string; signature: string } | string {
  const kind = kindOf(issue.labels);
  if (!kind) return `#${String(number)} is not a booth or level request: no vote to cast.`;
  if (requestFingerprint(issue) !== read)
    return `#${String(number)} doesn't read as it did under that fingerprint: it changed, or the fingerprint isn't the one you were given. Read it again with node scripts/assessment-read.ts ${String(number)}, assess what it says now, and vote with the fingerprint that prints.`;
  let chosen: unknown;
  try {
    chosen = JSON.parse(decision);
  } catch {
    return UNSOUND;
  }
  // Anything but an object has none of a decision's parts, so its vote is refused below.
  const given = Object(chosen) as Record<string, unknown>;
  const vote = {
    issue: number,
    assessor,
    request: read,
    kind,
    at: now.toISOString(),
    ...Object.fromEntries(
      DECIDED.filter((part) => part in given).map((part) => [part, given[part]]),
    ),
  } as Vote;
  const cast = castVote(vote, secret);
  // Read it back as the workflow will: a vote it would drop, or one with no reply to give, is refused here.
  const sound = readVote(cast.vote, cast.signature, [{ name: assessor, key: publicKeyOf(secret) }]);
  // Stryker disable next-line StringLiteral: whose reply and where its links go don't matter here, only that it has words.
  return sound && decisionReply(sound, 'author', '') !== undefined ? cast : UNSOUND;
}

/* v8 ignore start -- the command line: GitHub, through gh */
if (process.argv[1]?.endsWith('assessment-cast.ts')) {
  const [number = '', read = ''] = process.argv.slice(2);
  const { ASSESSOR: assessor = '', ASSESSOR_KEY: secret } = process.env;
  if (
    !/^\d+$/.test(number) ||
    !/^[0-9a-f]{64}$/.test(read) ||
    !/^[a-z0-9-]+$/.test(assessor) ||
    !secret
  )
    throw new Error(
      'Usage: assessment-cast.ts <issue number> <request fingerprint> < decision.json, with ASSESSOR and ASSESSOR_KEY set',
    );
  // gh fills {owner} and {repo} from the checkout this runs in.
  const gh = (path: string, body?: unknown) =>
    JSON.parse(
      execFileSync(
        'gh',
        ['api', `repos/{owner}/{repo}/${path}`, ...(body === undefined ? [] : ['--input', '-'])],
        { encoding: 'utf8', ...(body === undefined ? {} : { input: JSON.stringify(body) }) },
      ),
    ) as Record<string, unknown>;
  const now = new Date();
  const issue = readRequest((path) => gh(path), Number(number));
  const cast = ballot(
    readFileSync(0, 'utf8'),
    { number: Number(number), issue, read },
    assessor,
    secret,
    now,
  );
  if (typeof cast === 'string') {
    console.error(cast);
    process.exit(1);
  }
  // A commit of its own on top of main, so the workflow that wakes is main's.
  const main = (gh('git/ref/heads/main').object as { sha: string }).sha;
  const blob = (path: string, content: string) => ({ path, mode: '100644', type: 'blob', content });
  const tree = gh('git/trees', {
    base_tree: main,
    tree: [
      blob('assessment/vote.json', cast.vote),
      blob('assessment/vote.sig', `${cast.signature}\n`),
    ],
  }).sha;
  const commit = gh('git/commits', {
    message: `Assessment of #${number} by ${assessor}`,
    tree,
    parents: [main],
  }).sha;
  const branch = `assess/${number}/${assessor}-${String(Math.floor(now.getTime() / 1000))}`;
  gh('git/refs', { ref: `refs/heads/${branch}`, sha: commit });
  console.log(
    `Vote cast on #${number}, on the branch ${branch}. The factory applies it once every assessor agrees.`,
  );
}
/* v8 ignore stop */
