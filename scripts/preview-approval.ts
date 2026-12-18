/**
 * Whether a pull request's preview may go on the live site's address
 * (docs/adr/0101-previews-of-shared-code-wait-for-a-code-owner.md). A booth's
 * code runs in the sandbox, so its preview publishes with nobody approving,
 * as the booth itself merges. Anything else can change the page or the
 * sandbox itself, and needs a code owner's approval to merge: its preview
 * waits for that same approval, of the commit it shows.
 *
 *   PR_NUMBER=<number> HEAD_SHA=<sha> node scripts/preview-approval.ts
 *
 * Run by .github/workflows/pages.yml from main's own code, with GITHUB_TOKEN
 * and GITHUB_REPOSITORY set, so the code owners are main's. It prints
 * `publish` or `wait`, reads the pull request through the API and never
 * checks out or runs its code. The deploy runs it before any package is
 * installed, when main isn't built, so it and all it imports use Node alone.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { SETTINGS } from '../src/settings.ts';
import { get, getAll, githubClient, names, type GitHub } from './merge-gate-github.ts';
import { defaultOwners } from './merge-policy-approval.ts';
import { codeOwnerApprovers } from './merge-policy-approvers.ts';

/** The one folder CODEOWNERS gives no owner: what changes only here merges unreviewed. */
const BOOTHS = 'carnival/booths/';

/** Whether a change to `files` needs a code owner's approval to merge: any file outside the booths. */
export const needsCodeOwner = (files: readonly string[]) =>
  files.some((file) => !file.startsWith(BOOTHS));

/**
 * What to do with the preview of pull request `number` at head commit `sha`,
 * with CODEOWNERS' default `owners`. A renamed file counts at both its paths,
 * and a pull request with more files than GitHub lists is taken to change
 * shared code. The approval is read as the merge policy reads it: one given
 * before the branch was force-pushed, or before a hold, doesn't count.
 */
export async function previewVerdict(
  github: GitHub,
  { number, sha, owners }: { number: number; sha: string; owners: readonly string[] },
): Promise<'publish' | 'wait'> {
  const path = `pulls/${String(number)}`;
  type Asked = { user: { login: string }; changed_files: number; labels: { name: string }[] };
  const pull = await get<Asked>(github, path);
  const listed = await getAll<{ filename: string; previous_filename?: string }>(
    github,
    `${path}/files`,
  );
  const files = listed.flatMap((file) =>
    file.previous_filename ? [file.filename, file.previous_filename] : [file.filename],
  );
  if (listed.length >= pull.changed_files && !needsCodeOwner(files)) return 'publish';
  const approvers = await codeOwnerApprovers(
    github,
    { number, author: pull.user.login, sha, held: names(pull.labels).includes('needs-human') },
    owners,
  );
  return approvers.length > 0 ? 'publish' : 'wait';
}

/* v8 ignore start -- the command line: the environment, CODEOWNERS on disk and GitHub */
if (process.argv[1]?.endsWith('preview-approval.ts')) {
  const { GITHUB_TOKEN: token, GITHUB_REPOSITORY: repository, PR_NUMBER, HEAD_SHA } = process.env;
  if (
    !token ||
    !repository ||
    !/^\d+$/.test(PR_NUMBER ?? '') ||
    !/^[0-9a-f]{40}$/.test(HEAD_SHA ?? '')
  )
    throw new Error('Set GITHUB_TOKEN, GITHUB_REPOSITORY, PR_NUMBER and HEAD_SHA');
  const api = process.env.GITHUB_API_URL ?? SETTINGS.github.api;
  const codeowners = readFileSync(join(import.meta.dirname, '..', '.github/CODEOWNERS'), 'utf8');
  console.log(
    await previewVerdict(githubClient(api, repository, token), {
      number: Number(PR_NUMBER),
      sha: HEAD_SHA ?? '',
      owners: defaultOwners(codeowners),
    }),
  );
}
/* v8 ignore stop */
