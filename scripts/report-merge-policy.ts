/**
 * The merge policy's runner: posts the commit status `carnival/merge-policy`
 * on every open pull request's head commit (scripts/merge-policy-round.ts).
 *
 * Run by .github/workflows/merge-policy.yml from main's own code, with
 * GITHUB_TOKEN and GITHUB_REPOSITORY set, so the code owners it reads are
 * main's, never a pull request's. It reads pull requests through the API and
 * never checks out or runs their code. DRY_RUN=1 only prints what it would
 * post.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { SETTINGS } from '../src/settings.ts';
import { githubClient } from './merge-gate-github.ts';
import { defaultOwners } from './merge-policy-approval.ts';
import { reportMergePolicy } from './merge-policy-round.ts';

const token = process.env.GITHUB_TOKEN;
const repository = process.env.GITHUB_REPOSITORY;
if (!token || !repository) throw new Error('Set GITHUB_TOKEN and GITHUB_REPOSITORY');
const api = process.env.GITHUB_API_URL ?? SETTINGS.github.api;
const codeowners = readFileSync(join(import.meta.dirname, '..', '.github/CODEOWNERS'), 'utf8');

const ok = await reportMergePolicy(githubClient(api, repository, token), {
  repository,
  owners: defaultOwners(codeowners),
  dryRun: process.env.DRY_RUN === '1',
});
if (!ok) process.exitCode = 1;
