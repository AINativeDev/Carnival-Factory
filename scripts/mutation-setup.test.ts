import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { mutatedFiles } from './mutation-score';

/**
 * The weekly mutation run's setup (ADR 0061): its parts, Stryker's config and
 * the pull request's own list of files to mutate must agree on what is never
 * mutated, the tests' own helpers. A --mutate on Stryker's command line
 * replaces the config's whole list, exclusions and all, which once had the
 * weekly run mutate a test helper and fail.
 */
const read = (path: string) => readFileSync(join(import.meta.dirname, '..', path), 'utf8');
const config = read('stryker.config.mjs');
const weekly = read('.github/workflows/mutation.yml');

/** The files the config never mutates, as its mutate list's `!` patterns name them. */
const mutateList = config.slice(
  config.indexOf('mutate: ['),
  config.indexOf('],', config.indexOf('mutate: [')),
);
const excluded = [...mutateList.matchAll(/'!([^']+)'/g)].map((match) => match[1]);

describe('the weekly mutation run', () => {
  it('gives Stryker its part through the config, never a --mutate that drops the exclusions', () => {
    expect(weekly).toContain('MUTATE_PART: ${{ matrix.mutate }}');
    expect(weekly).not.toContain('--mutate');
    expect(config).toContain("process.env.MUTATE_PART || '{src,scripts,lint}/**/*.ts'");
  });

  it("keeps GitHub's own reporting out of the mutant runs, which would overflow the job summary", () => {
    expect(weekly).toContain('env -u GITHUB_ACTIONS -u GITHUB_STEP_SUMMARY npx stryker run');
  });

  it("excludes the same test helpers as a pull request's own list of files to mutate", () => {
    expect(excluded).toEqual([
      '**/*.test.ts',
      '**/*.d.ts',
      'src/test-support/**',
      'src/northpole/sandbox-fakes.ts',
      'scripts/merge-gate-world.ts',
    ]);
    const helpers = [
      'src/test-support/x.ts',
      'src/northpole/sandbox-fakes.ts',
      'scripts/merge-gate-world.ts',
    ];
    expect(mutatedFiles(helpers)).toEqual([]);
    expect(mutatedFiles(['src/a.test.ts', 'src/a.d.ts', 'src/a.ts'])).toEqual(['src/a.ts']);
  });
});
