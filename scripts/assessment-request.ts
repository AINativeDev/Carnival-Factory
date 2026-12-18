/**
 * A booth or level request as the assessment reads it
 * (docs/adr/0082-assessed-by-consensus.md): the issue, and the part of its
 * thread that belongs to the request. The assessors and the workflow read a
 * request through this one file, so the fingerprint a vote carries and the
 * one the workflow checks it against are made of the same things.
 */
import { acceptedAs, askedAbout, DECISION_MARKER } from './assessment-consensus.ts';
import { fingerprint, type ThreadEntry } from './assessment-vote.ts';
import { ACTIONS_BOT } from './ticket-edits.ts';

/** An issue as the API gives it, as much as the assessment reads. */
export interface ApiIssue {
  title: string;
  body: string | null;
  state: string;
  user: { login: string; id: number };
  labels: { name: string }[];
  pull_request?: unknown;
  updated_at: string;
}

/** A comment as the API gives it. */
export interface ApiComment {
  id: number;
  body?: string | null;
  user: { id: number } | null;
}

/** A request: the issue and its thread. */
export interface RequestIssue {
  title: string;
  body: string | null;
  state: string;
  author: string;
  labels: readonly string[];
  isPull: boolean;
  /** When anything on the issue last changed. */
  updatedAt: string;
  /**
   * The factory's replies and the author's comments from the factory's first
   * reply on, oldest first. Nobody else's, and nothing the author said before
   * the factory asked: until then the request is its title and body.
   */
  thread: readonly ThreadEntry[];
}

const LABEL = { booth: 'booth-request', level: 'level-request' } as const;

/** Which kind of request an issue is: one of the two labels, never both. */
export function kindOf(labels: readonly string[]): 'booth' | 'level' | undefined {
  const booth = labels.includes(LABEL.booth);
  if (booth === labels.includes(LABEL.level)) return undefined;
  return booth ? 'booth' : 'level';
}

/** The label a kind of request carries. */
export const labelOf = (kind: 'booth' | 'level') => LABEL[kind];

/**
 * A request from the API's issue and its comments. People are told apart by
 * numeric id: the author's comments are the author's, and a reply is the
 * factory's only when GitHub Actions' own bot wrote it and it starts with the
 * decision's marker. The thread starts at the factory's first reply: a
 * comment of the author's counts once the factory has asked something, which
 * is also when a comment starts a new assessment (tessl.json).
 */
export function requestIssue(issue: ApiIssue, comments: readonly ApiComment[]): RequestIssue {
  const said = comments.flatMap(({ id, body, user }): ThreadEntry[] => {
    const text = body ?? '';
    if (user?.id === issue.user.id) return [{ id, by: 'author', body: text }];
    return user?.id === ACTIONS_BOT && text.startsWith(DECISION_MARKER)
      ? [{ id, by: 'factory', body: text }]
      : [];
  });
  const asked = said.findIndex(({ by }) => by === 'factory');
  const thread = asked === -1 ? [] : said.slice(asked);
  return {
    title: issue.title,
    body: issue.body,
    state: issue.state,
    author: issue.user.login,
    labels: issue.labels.map(({ name }) => name),
    isPull: issue.pull_request !== undefined,
    updatedAt: issue.updated_at,
    thread,
  };
}

/** The fingerprint of a request as it reads now. */
export const requestFingerprint = (issue: RequestIssue) =>
  fingerprint(issue.title, issue.body ?? '', issue.thread);

/**
 * Whether the author has changed anything since the factory last asked them
 * something: a comment after the question, or a title, body or earlier
 * comment that no longer reads as it did when the question was asked. With no
 * question of the factory's on record there is nothing to have answered.
 */
export function answered(issue: RequestIssue): boolean {
  const last = issue.thread.map(({ by }) => by).lastIndexOf('factory');
  // Only a reply of the factory's says what was asked about: an author can write the same line.
  const question = issue.thread.filter(({ by }) => by === 'factory').at(-1);
  const asked = question === undefined ? undefined : askedAbout(question.body);
  if (asked === undefined) return false;
  const before = fingerprint(issue.title, issue.body ?? '', issue.thread.slice(0, last));
  return last < issue.thread.length - 1 || before !== asked;
}

/**
 * Whether a request still reads as it did when the assessors accepted it:
 * the factory's last reply is the accept, it names the fingerprint of
 * everything before it, and the author has said nothing since. An edit to the
 * title or body, or a comment after the accept, may ask for something nobody
 * assessed, so it no longer counts as accepted.
 */
export function stillAsAccepted(issue: RequestIssue): boolean {
  const last = issue.thread.map(({ by }) => by).lastIndexOf('factory');
  const accepted = acceptedAs(issue.thread[last]?.body ?? '');
  if (accepted === undefined || last !== issue.thread.length - 1) return false;
  return fingerprint(issue.title, issue.body ?? '', issue.thread.slice(0, last)) === accepted;
}

/** How many comments one page of the API holds. */
const PAGE = 100;

/**
 * Issue `number` and every page of its comments, read through `get`, which
 * answers a path under the repository with its parsed JSON and throws when
 * GitHub does not answer.
 */
export function readRequest(get: (path: string) => unknown, number: number): RequestIssue {
  const issue = get(`issues/${String(number)}`) as ApiIssue;
  const comments: ApiComment[] = [];
  for (let page = 1; ; page++) {
    const batch = get(
      `issues/${String(number)}/comments?per_page=${String(PAGE)}&page=${String(page)}`,
    ) as ApiComment[];
    comments.push(...batch);
    if (batch.length < PAGE) return requestIssue(issue, comments);
  }
}
