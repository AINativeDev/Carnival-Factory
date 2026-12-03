/**
 * The workflow's side of an assessment
 * (docs/adr/0082-assessed-by-consensus.md): it finds every request that has a
 * vote waiting, or has waited too long for one, and settles each
 * (scripts/assessment-settle.ts). It runs from main's own checkout with GitHub
 * Actions' token, so the decision on an issue is made by this code and the
 * assessors' signed votes, never by an agent that can write to issues.
 *
 * Run as `node scripts/assessment-apply.ts`, with GH_TOKEN and
 * GITHUB_REPOSITORY set, and DRY_RUN to see what it would do.
 */
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  requestIssue,
  SETTLED,
  settle,
  type ApiIssue,
  type CastVote,
  type SettleCalls,
} from './assessment-settle.ts';
import type { Assessor } from './assessment-vote.ts';

/** A vote's branch: `assess/<issue>/<anything>`, as the assessors push them. */
const VOTE_REF = /^refs\/heads\/assess\/(\d{1,9})\/[\w.-]+$/;
/** The most branches read for one request: two assessors need two. */
export const MOST_VOTES = 10;
/** The longest a vote's file may be: its longest parts are a few hundred characters. */
export const LONGEST_VOTE = 4000;

/** The issue a vote's branch is for, or undefined for any other branch. */
export const votedIssue = (ref: string): number | undefined => {
  const number = VOTE_REF.exec(ref)?.[1];
  return number === undefined ? undefined : Number(number);
};

/**
 * The requests to look at, lowest first: each one with a vote's branch, and
 * each open request nobody has answered yet, which is how one whose assessors
 * never voted still reaches a maintainer.
 */
export function requestsToSettle(refs: readonly string[], open: readonly ApiIssue[]): number[] {
  const unanswered = open
    .map((issue) => ({ number: issue.number, ...requestIssue(issue) }))
    .filter(
      ({ isPull, labels }) =>
        !isPull && ![...SETTLED, 'needs-info'].some((label) => labels.includes(label)),
    )
    .map(({ number }) => number);
  const voted = refs.map(votedIssue).filter((number) => number !== undefined);
  return [...new Set([...voted, ...unanswered])].sort((a, b) => a - b);
}

/* v8 ignore start -- the command line: GitHub, through gh */
if (process.argv[1]?.endsWith('assessment-apply.ts')) {
  const { GITHUB_REPOSITORY: repository = '', GITHUB_SERVER_URL: server = 'https://github.com' } =
    process.env;
  if (!repository) throw new Error('Set GITHUB_REPOSITORY to settle its requests.');
  const repo = `repos/${repository}`;
  // With DRY_RUN set, every write is printed instead of made.
  const gh = (...args: string[]) => {
    if (process.env.DRY_RUN && args[0] === '-X') {
      console.log(`would: ${args.join(' ')}`);
      return '';
    }
    return execFileSync('gh', ['api', ...args], { encoding: 'utf8' });
  };
  /** One JSON value per line, as `--jq` prints a list's items. */
  const lines = <T>(...args: string[]) =>
    gh('--paginate', ...args)
      .split('\n')
      .filter(Boolean)
      .map((line) => JSON.parse(line) as T);
  /** A call that may fail without stopping the rest: what failed goes in the log. */
  const attempt = (what: string, call: () => void) => {
    try {
      call();
    } catch (error) {
      console.error(`${what} failed: ${error instanceof Error ? error.message : String(error)}`);
    }
  };
  const refsOf = (prefix: string) =>
    lines<{ ref: string; sha: string }>(
      `${repo}/git/matching-refs/heads/${prefix}`,
      '--jq',
      '.[] | {ref, sha: .object.sha}',
    ).filter(({ ref }) => votedIssue(ref) !== undefined);
  const file = (sha: string, name: string) =>
    gh(
      '-H',
      'Accept: application/vnd.github.raw',
      `${repo}/contents/assessment/${name}?ref=${sha}`,
    );
  const calls: SettleCalls = {
    issue: (number) => {
      try {
        return requestIssue(JSON.parse(gh(`${repo}/issues/${String(number)}`)) as ApiIssue);
      } catch {
        return undefined;
      }
    },
    openRequests: (author, label) =>
      lines<number>(
        `${repo}/issues?state=open&creator=${encodeURIComponent(author)}&labels=${label}&per_page=100`,
        '--jq',
        '.[] | select(.pull_request | not) | .number',
      ),
    votes: (issue) =>
      refsOf(`assess/${String(issue)}/`)
        .slice(-MOST_VOTES)
        .flatMap(({ sha }): CastVote[] => {
          try {
            const cast = { vote: file(sha, 'vote.json'), signature: file(sha, 'vote.sig').trim() };
            return cast.vote.length <= LONGEST_VOTE ? [cast] : [];
          } catch {
            return [];
          }
        }),
    label: (issue, add, remove) => {
      for (const name of remove)
        attempt(`Removing ${name}`, () =>
          gh('-X', 'DELETE', `${repo}/issues/${String(issue)}/labels/${name}`),
        );
      gh(
        '-X',
        'POST',
        `${repo}/issues/${String(issue)}/labels`,
        ...add.flatMap((name) => ['-f', `labels[]=${name}`]),
      );
    },
    comment: (issue, body) => {
      gh('-X', 'POST', `${repo}/issues/${String(issue)}/comments`, '-f', `body=${body}`);
    },
    close: (issue) => {
      gh(
        '-X',
        'PATCH',
        `${repo}/issues/${String(issue)}`,
        '-f',
        'state=closed',
        '-f',
        'state_reason=not_planned',
      );
    },
    dropVotes: (issue) => {
      for (const { ref } of refsOf(`assess/${String(issue)}/`))
        attempt(`Deleting ${ref}`, () => gh('-X', 'DELETE', `${repo}/git/${ref}`));
    },
    // GitHub Actions' own label starts no workflow, so the two that follow an accepted request are started here.
    started: (issue) => {
      if (process.env.DRY_RUN) return;
      attempt('The progress comment', () =>
        execFileSync('node', ['scripts/request-progress.ts', 'issue', String(issue)], {
          stdio: 'inherit',
        }),
      );
      attempt('The deploy', () =>
        gh('-X', 'POST', `${repo}/actions/workflows/pages.yml/dispatches`, '-f', 'ref=main'),
      );
    },
  };
  const assessors = JSON.parse(
    readFileSync(join(import.meta.dirname, 'assessors.json'), 'utf8'),
  ) as Assessor[];
  const open = ['booth-request', 'level-request'].flatMap((label) =>
    lines<ApiIssue>(`${repo}/issues?state=open&labels=${label}&per_page=100`, '--jq', '.[]'),
  );
  const refs = refsOf('assess/').map(({ ref }) => ref);
  let failed = false;
  for (const number of requestsToSettle(refs, open)) {
    try {
      console.log(settle(calls, number, assessors, `${server}/${repository}`, new Date()));
    } catch (error) {
      failed = true;
      console.error(
        `#${String(number)}: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }
  if (failed) process.exit(1);
}
/* v8 ignore stop */
