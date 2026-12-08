import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { DEBT_TITLE } from './mutation-debt';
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
      'scripts/test-support/**',
      'src/northpole/sandbox-fakes.ts',
      'scripts/merge-gate-world.ts',
    ]);
    const helpers = [
      'src/test-support/x.ts',
      'scripts/test-support/fake-github.ts',
      'src/northpole/sandbox-fakes.ts',
      'scripts/merge-gate-world.ts',
    ];
    expect(mutatedFiles(helpers)).toEqual([]);
    expect(mutatedFiles(['src/a.test.ts', 'src/a.d.ts', 'src/a.ts'])).toEqual(['src/a.ts']);
  });
});

describe("Stryker's copy of the project", () => {
  /** The patterns the config leaves out of the copy, as its ignorePatterns list names them. */
  const ignoreList = config.slice(
    config.indexOf('ignorePatterns: ['),
    config.indexOf('],', config.indexOf('ignorePatterns: [')),
  );
  // Its comments are prose, apostrophes and all, so they go before the quotes are read.
  const ignored = [...ignoreList.replaceAll(/\/\/.*$/gm, '').matchAll(/'([^']+)'/g)].map(
    (match) => match[1],
  );

  it("keeps git's history and leaves out the factory's own files, some of them symlinked folders it can't copy", () => {
    expect(ignored).toEqual([
      '!.git',
      '.claude/skills',
      '.agents',
      '.tessl',
      '.cloud-launch',
      'launch-result.json',
      '.local',
    ]);
  });

  it('still copies the Claude Code hooks: only their skills are left out', () => {
    expect(ignored).not.toContain('.claude');
  });
});

describe('the ticket a failing weekly run files', () => {
  const debtJob = weekly.slice(weekly.indexOf('  debt:'));
  const tessl = JSON.parse(read('tessl.json')) as {
    triggers: Record<
      string,
      { on: string[]; when: Record<string, unknown>; action: { use: string } }
    >;
  };

  it('is filed only from main, once a part fails, with the title the script gives it', () => {
    expect(debtJob).toContain("if: failure() && github.ref == 'refs/heads/main'");
    expect(debtJob).toContain('needs: mutation');
    // The handoff updates the open issue rather than filing another (ADR 0074).
    expect(debtJob).toContain(
      `node scripts/ticket-handoff.ts mutation-debt '${DEBT_TITLE}' < "$RUNNER_TEMP/debt.md"`,
    );
  });

  it("starts the implement loop only for GitHub Actions' own bot, by its numeric id, on that ticket", () => {
    const trigger = Object.entries(tessl.triggers).find(
      ([name]) => name === 'implement-mutation-debt',
    )?.[1];
    expect(trigger?.on).toEqual(['github:issues.labeled']);
    expect(trigger?.when).toEqual({
      'event.label.name': 'tessl',
      'event.sender.id': { in: [41898282] },
      'event.issue.labels.*.name': { any: { equals: 'mutation-debt' } },
    });
    expect(trigger?.action.use).toBe('implement');
  });
});
