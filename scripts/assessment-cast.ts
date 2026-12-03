/**
 * How an assessor hands in its vote on a request
 * (docs/adr/0082-assessed-by-consensus.md). The assessor decides; this script
 * does the rest, so the model never writes what must be exact: it reads the
 * request, fingerprints its title and body, signs the vote with the key only
 * this assessor's environment holds, and pushes the two files on a branch of
 * their own, `assess/<issue>/<assessor>-<time>`, which wakes the workflow that
 * settles the request (scripts/assessment-apply.ts).
 *
 * Run as `node scripts/assessment-cast.ts <issue number> < decision.json`,
 * in an assessor's environment, which sets ASSESSOR and ASSESSOR_KEY. The
 * decision comes on standard input, never as a path, so the script opens no
 * file a caller names.
 */
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { decisionReply } from './assessment-consensus.ts';
import { kindOf } from './assessment-settle.ts';
import { castVote, fingerprint, publicKeyOf, readVote, type Vote } from './assessment-vote.ts';

/** The request an assessor read, as much of it as a vote carries. */
export interface AssessedIssue {
  number: number;
  title: string;
  body: string | null;
  labels: readonly string[];
}

/** The parts of a vote that are the assessor's to choose; the script fills in the rest. */
const DECIDED = ['verdict', 'ask', 'what', 'proposal', 'options', 'reason', 'instead'] as const;

const UNSOUND =
  'That decision is not one the factory can apply. Give {"verdict": "accept"}, or {"verdict": "decline", "reason"} with an optional "instead", or {"verdict": "needs-info"} with "ask": "proposal" and "what" and "proposal", "ask": "question" and two or three "options", or "ask": "booth-first". Keep "what" to 160 characters, "reason" and "instead" to 300, "proposal" to 700 and each option to 200.';

/**
 * The signed vote an assessor's decision makes on `issue`, or the words that
 * say why it makes none. Only what the assessor may choose is taken from the
 * decision: the issue, the assessor, the fingerprint and the time are this
 * script's.
 */
export function ballot(
  decision: string,
  issue: AssessedIssue,
  assessor: string,
  secret: string,
  now: Date,
): { vote: string; signature: string } | string {
  const kind = kindOf(issue.labels);
  if (!kind) return `#${String(issue.number)} is not a booth or level request: no vote to cast.`;
  let chosen: unknown;
  try {
    chosen = JSON.parse(decision);
  } catch {
    return UNSOUND;
  }
  // Anything but an object has none of a decision's parts, so its vote is refused below.
  const given = Object(chosen) as Record<string, unknown>;
  const vote = {
    issue: issue.number,
    assessor,
    request: fingerprint(issue.title, issue.body ?? ''),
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
  const number = process.argv[2] ?? '';
  const { ASSESSOR: assessor = '', ASSESSOR_KEY: secret } = process.env;
  if (!/^\d+$/.test(number) || !/^[a-z0-9-]+$/.test(assessor) || !secret)
    throw new Error(
      'Usage: assessment-cast.ts <issue number> < decision.json, with ASSESSOR and ASSESSOR_KEY set',
    );
  // gh fills {owner} and {repo} from the checkout this runs in.
  const repo = 'repos/{owner}/{repo}';
  const gh = (path: string, body?: unknown) =>
    JSON.parse(
      execFileSync(
        'gh',
        ['api', `${repo}/${path}`, ...(body === undefined ? [] : ['--input', '-'])],
        {
          encoding: 'utf8',
          ...(body === undefined ? {} : { input: JSON.stringify(body) }),
        },
      ),
    ) as Record<string, unknown>;
  const read = gh(`issues/${number}`) as unknown as {
    title: string;
    body: string | null;
    labels: { name: string }[];
  };
  const issue = { ...read, number: Number(number), labels: read.labels.map(({ name }) => name) };
  const now = new Date();
  const cast = ballot(readFileSync(0, 'utf8'), issue, assessor, secret, now);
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
