/**
 * The world the merge policy's tests start from: the merge gate's own
 * (scripts/merge-gate-world.ts), factory pull request #7 for holly's booth,
 * with what only the reporter reads added: each required workflow's run of
 * the head commit, who accepted the request, and a branch level with main.
 * A test changes one route, then runs a round against it.
 */
import { expect, vi } from 'vitest';
import { DECISION_MARKER } from '../assessment-consensus.ts';
import { requestFingerprint, requestIssue, type ApiIssue } from '../assessment-request.ts';
import { scriptedGitHub, type Routes } from '../merge-gate-fake-github.ts';
import { boothPull, boothRequest, mergeableBooth, SHA } from '../merge-gate-world.ts';
import { reportMergePolicy } from '../merge-policy-round.ts';

export const REPOSITORY = 'elves/carnival';
/** CODEOWNERS' default line in this world: the maintainer and two more. */
const OWNERS = ['jedi4ever', 'joe', 'stuart'];
export const ACTIONS = 41898282;
export const MAINTAINER = 70908;
const HOLLY = 7;

/** Pull request #7 as the reporter lists it: with the branch it would merge into. */
export const pull = (change: object = {}) => boothPull({ base: { ref: 'main' }, ...change });

/** Booth request #5 as the assessment reads it. */
export const request = (change: object = {}) =>
  boothRequest({
    user: { login: 'Holly', type: 'User', id: HOLLY },
    updated_at: '2026-12-01T11:00:00Z',
    ...change,
  }) as unknown as ApiIssue;

/** The factory's accept of `issue` as it read with nothing said on it yet. */
export const accept = (issue: ApiIssue = request()) => ({
  id: 50,
  user: { id: ACTIONS },
  body: `${DECISION_MARKER}\nThanks.\n<!-- accepted:${requestFingerprint(requestIssue(issue, []))} -->`,
});

/** `tessl` going onto an issue, by the account with numeric id `by`. */
export const labelled = (by: number | null) => ({
  event: 'labeled',
  label: { name: 'tessl' },
  actor: by === null ? null : { id: by },
});

/** A code owner's review of `sha`, given at `submitted_at`. */
export const approval = (
  login: string,
  state = 'APPROVED',
  sha = SHA,
  submitted_at = '2026-12-01T11:30:00Z',
) => ({ user: { login }, state, commit_id: sha, body: '', submitted_at });

/** `needs-human` going onto a pull request at `created_at`. */
export const held = (created_at: string) => ({
  event: 'labeled',
  label: { name: 'needs-human' },
  created_at,
});

const passed = (...names: string[]) => ({
  jobs: names.map((name) => ({ name, status: 'completed', conclusion: 'success' })),
});
export const runsOf = (workflow: string) =>
  `GET actions/workflows/${workflow}/runs?head_sha=${SHA}`;
export const BEHIND = `GET compare/main...${SHA}`;
export const STATUSES = `GET commits/${SHA}/statuses`;

/** The routes of a GitHub where pull request #7 passes the merge policy as a booth. */
export function passingBooth(): Routes {
  return {
    ...mergeableBooth(),
    'GET pulls?state=open': [pull()],
    'GET issues/5': request(),
    'GET issues/5/events': [labelled(ACTIONS)],
    'GET issues/5/comments': [accept()],
    [runsOf('ci.yml')]: { workflow_runs: [{ id: 1, event: 'pull_request' }] },
    'GET actions/runs/1/jobs?filter=latest': passed('check'),
    [runsOf('booth-ownership.yml')]: { workflow_runs: [{ id: 2, event: 'pull_request_target' }] },
    'GET actions/runs/2/jobs?filter=latest': passed('ownership'),
    [runsOf('preview-build.yml')]: { workflow_runs: [{ id: 3, event: 'pull_request' }] },
    'GET actions/runs/3/jobs?filter=latest': passed('build', 'smoke'),
    [BEHIND]: { behind_by: 0 },
  };
}

/** Runs one round against `routes`, and returns what it asked GitHub and what it printed. */
export async function runRound(routes: Routes, { dryRun = false } = {}) {
  const github = scriptedGitHub(routes);
  const logs: string[] = [];
  const errors: string[] = [];
  vi.spyOn(console, 'log').mockImplementation((line: string) => logs.push(line));
  vi.spyOn(console, 'error').mockImplementation((line: string) => errors.push(line));
  try {
    const ok = await reportMergePolicy(github.client, {
      repository: REPOSITORY,
      owners: OWNERS,
      dryRun,
    });
    return { ...github, ok, logs, errors };
  } finally {
    vi.restoreAllMocks();
  }
}

/** The one status a round posted on the head commit, or undefined when it posted none. */
export async function statusOf(routes: Routes) {
  const run = await runRound(routes);
  const writes = run.writes();
  // Whatever a round decides, a status on the head commit is all it may write, and once.
  const elsewhere = writes
    .map(({ method, path }) => `${method} ${path}`)
    .filter((write) => write !== `POST statuses/${SHA}`);
  expect(elsewhere).toEqual([]);
  expect(writes.length).toBeLessThanOrEqual(1);
  return writes.at(0)?.body as { context: string; state: string; description: string } | undefined;
}
