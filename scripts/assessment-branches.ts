/**
 * The branches the assessors hand their votes in on
 * (docs/adr/0082-assessed-by-consensus.md): `assess/<issue>/<assessor>-<time>`,
 * each holding one vote's text and its signature. Reading them tells apart a
 * branch that holds no vote, which is skipped, from one that could not be read
 * just now, which must stop the settling: a vote that is there but unread
 * would otherwise count as a vote that never came.
 */
import type { CastVote } from './assessment-settle.ts';

/** A vote's branch, as the assessors push them. */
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

/** Whether a failed `gh api` call failed because there is no such thing, and not for a passing reason. */
export function notFound(error: unknown): boolean {
  const said = (error as { stderr?: unknown } | null)?.stderr;
  return typeof said === 'string' && said.includes('(HTTP 404)');
}

/**
 * The votes handed in on the branches at `commits`, the last `MOST_VOTES` of
 * them, read through `file`, which gives one of a commit's two files and
 * throws as `gh api` does. A branch without its files, or with a vote too
 * long to be one, holds no vote. Any other failure is thrown on, so the
 * caller settles nothing and the votes stay for a later run.
 */
export function handedIn(
  commits: readonly string[],
  file: (commit: string, name: 'vote.json' | 'vote.sig') => string,
): CastVote[] {
  return commits.slice(-MOST_VOTES).flatMap((commit) => {
    try {
      const cast = { vote: file(commit, 'vote.json'), signature: file(commit, 'vote.sig').trim() };
      return cast.vote.length <= LONGEST_VOTE ? [cast] : [];
    } catch (error) {
      if (notFound(error)) return [];
      throw error;
    }
  });
}
