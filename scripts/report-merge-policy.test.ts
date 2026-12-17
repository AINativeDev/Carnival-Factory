/**
 * Pins the merge policy's runner as the workflow starts it: its settings from
 * the environment, main's own CODEOWNERS, and the exit code it leaves.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { HttpFailure, scriptedGitHub, type Routes } from './merge-gate-fake-github.ts';
import { SHA } from './merge-gate-world.ts';
import { defaultOwners } from './merge-policy-approval.ts';
import { approval, passingBooth, pull, REPOSITORY } from './test-support/merge-policy-world.ts';

const API = 'https://api.github.test';
const [maintainer = '', other = ''] = defaultOwners(
  readFileSync(join(import.meta.dirname, '..', '.github/CODEOWNERS'), 'utf8'),
);
const person = pull({
  user: { login: maintainer, type: 'User' },
  head: { ref: 'fix-docs', sha: SHA, repo: { full_name: REPOSITORY } },
});

/** Runs the runner once against `routes`, as the workflow does. */
async function run(routes: Routes, env: Record<string, string | undefined> = {}) {
  const github = scriptedGitHub(routes);
  const settings = { GITHUB_TOKEN: 'token', GITHUB_REPOSITORY: REPOSITORY, GITHUB_API_URL: API };
  for (const [name, value] of Object.entries({ DRY_RUN: '', ...settings, ...env }))
    vi.stubEnv(name, value);
  // With no API named, only GitHub's own address is served: any other gets no answer.
  const served = 'GITHUB_API_URL' in env ? 'https://api.github.com' : API;
  vi.stubGlobal('fetch', github.fetchFrom(served, REPOSITORY));
  vi.spyOn(console, 'log').mockImplementation(() => {});
  vi.spyOn(console, 'error').mockImplementation(() => {});
  vi.resetModules();
  await import('./report-merge-policy.ts');
  return { writes: github.writes(), exitCode: process.exitCode };
}

afterEach(() => {
  process.exitCode = undefined;
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('the merge policy’s runner', () => {
  it('posts the status with the workflow’s token, on the API it was given', async () => {
    const { writes, exitCode } = await run(passingBooth());
    expect(writes.map(({ method, path }) => `${method} ${path}`)).toEqual([`POST statuses/${SHA}`]);
    expect(exitCode).toBeUndefined();
  });

  it('takes its code owners from this repository’s own CODEOWNERS', async () => {
    const routes = (login: string) => ({
      ...passingBooth(),
      'GET pulls?state=open': [person],
      'GET pulls/7/reviews': [approval(login)],
    });
    const state = async (login: string) =>
      ((await run(routes(login))).writes[0]?.body as { state: string }).state;
    expect(await state(other)).toBe('success');
    expect(await state(maintainer)).toBe('pending');
    expect(await state('holly')).toBe('pending');
  });

  it('writes nothing on a dry run, and only then', async () => {
    expect((await run(passingBooth(), { DRY_RUN: '1' })).writes).toEqual([]);
    expect((await run(passingBooth(), { DRY_RUN: 'true' })).writes).toHaveLength(1);
  });

  it('uses GitHub’s own API when none is named', async () => {
    const { writes } = await run(passingBooth(), { GITHUB_API_URL: undefined });
    expect(writes).toHaveLength(1);
  });

  it('exits non-zero when a pull request couldn’t be reported on', async () => {
    const routes = { ...passingBooth(), 'GET pulls/7/reviews': new HttpFailure(500) };
    expect((await run(routes)).exitCode).toBe(1);
  });

  it('refuses to start without its token or its repository', async () => {
    const missing = 'Set GITHUB_TOKEN and GITHUB_REPOSITORY';
    await expect(run(passingBooth(), { GITHUB_TOKEN: '' })).rejects.toThrow(missing);
    await expect(run(passingBooth(), { GITHUB_REPOSITORY: '' })).rejects.toThrow(missing);
  });
});
