import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * How the workflows hold what they're trusted with
 * (docs/adr/0078-workflows-hold-their-tokens-close.md): actions pinned to a
 * commit, no token written where a later step's code could read it, and no
 * package's install script run in a job that may write to the repository.
 */
const root = join(import.meta.dirname, '..');
const dir = join(root, '.github/workflows');
/** A workflow's text without its comment lines: what it runs, not what it says. */
const code = (text: string) =>
  text
    .split('\n')
    .filter((line) => !line.trim().startsWith('#'))
    .join('\n');
const workflows = readdirSync(dir)
  .filter((name) => /\.ya?ml$/.test(name))
  .map((name) => ({ name, text: code(readFileSync(join(dir, name), 'utf8')) }));

/** Each job of a workflow, by name, as its own text. */
function jobsOf(text: string): { job: string; body: string }[] {
  const [, jobs = ''] = text.split(/^jobs:\n/m);
  return jobs
    .split(/^(?= {2}[\w-]+:\s*$)/m)
    .filter((body) => body.trim())
    .map((body) => ({ job: /^ {2}([\w-]+):/.exec(body)?.[1] ?? '', body }));
}

/**
 * The jobs whose token may write. A job's own `permissions:` replaces the
 * workflow's, and a job without one inherits them, so write access set above
 * the jobs counts for every job that doesn't narrow it.
 */
function writingJobs(among = workflows): { where: string; body: string }[] {
  return among.flatMap(({ name, text }) => {
    const [above = ''] = text.split(/^jobs:\n/m);
    const inherited = /: write\b/.test(above);
    return jobsOf(text)
      .filter(({ body }) => (/^ {4}permissions:/m.test(body) ? /: write\b/.test(body) : inherited))
      .map(({ job, body }) => ({ where: `${name} ${job}`, body }));
  });
}

/** The minutes each pull request job may run, as docs/specs/checks-and-tests.md gives them. */
const TIME_LIMITS = {
  'ci.yml check': 90,
  'ci.yml shell': 15,
  'ci.yml smoke-main': 120,
  'preview-build.yml build': 90,
  'preview-build.yml smoke': 180,
};

describe('the workflows', () => {
  it('pin every action to a commit, with its version beside it for Dependabot', () => {
    const uses = workflows.flatMap(({ name, text }) =>
      [...text.matchAll(/(?<![\w-])uses: (\S+)(.*)/g)].map(([, action, rest]) => ({
        name,
        action,
        rest,
      })),
    );
    expect(uses.length).toBeGreaterThan(20);
    for (const { name, action, rest } of uses) {
      expect(action, name).toMatch(/^[\w.-]+\/[\w./-]+@[0-9a-f]{40}$/);
      expect(rest, `${name}: ${action}`).toMatch(/^ # v\d/);
    }
  });

  it('keep the token out of every checkout, so it isn’t saved in .git/config', () => {
    const checkouts = workflows.flatMap(({ name, text }) =>
      text
        .split(/\n(?=\s+- (?:name|uses|run|id|if|env|with):)/)
        .filter((step) => step.includes('uses: actions/checkout@'))
        .map((step) => ({ name, step })),
    );
    expect(checkouts.length).toBeGreaterThan(8);
    for (const { name, step } of checkouts) {
      expect(step, name).toContain('persist-credentials: false');
    }
  });

  it('never write a token into a git address, where it stays on disk for later steps', () => {
    for (const { name, text } of workflows) {
      expect(text, name).not.toMatch(/x-access-token:|https:\/\/[^/\s]*\$\{?\w*TOKEN/);
    }
  });

  it('reserve the required check name for CI', () => {
    const checks = workflows.flatMap(({ name, text }) =>
      jobsOf(text)
        .filter(({ job, body }) => (/^ {4}name: (.+)$/m.exec(body)?.[1] ?? job) === 'check')
        .map(() => name),
    );
    expect(checks).toEqual(['ci.yml']);
  });

  it('bound PR work, each job by its own limit, and keep package install scripts out of builds', () => {
    const limits: Record<string, number> = {};
    for (const { name, text } of workflows) {
      if (!['ci.yml', 'preview-build.yml'].includes(name)) continue;
      for (const { job, body } of jobsOf(text)) {
        // A job with no limit reads as NaN, and a new job as a key the list lacks.
        limits[`${name} ${job}`] = Number(/^ {4}timeout-minutes: (\d+)$/m.exec(body)?.[1]);
        for (const [install] of body.matchAll(/npm ci\b[^\n]*/g)) {
          expect(install, job).toContain('--ignore-scripts');
        }
      }
    }
    expect(limits).toEqual(TIME_LIMITS);
  });

  it('disable package caching in write jobs, whether the job or its workflow grants the access', () => {
    const settingUpNode = writingJobs().filter(({ body }) =>
      body.includes('uses: actions/setup-node@'),
    );
    expect(settingUpNode.map(({ where }) => where)).toContain('auto-merge-booths.yml gate');
    for (const { where, body } of settingUpNode) {
      expect(body, where).toContain('package-manager-cache: false');
      expect(body, where).not.toMatch(/^ +cache:/m);
    }
  });

  it('read a job’s write access from its own permissions first, and its workflow’s otherwise', () => {
    const jobs = [
      '  inherits:\n    runs-on: ubuntu-latest',
      '  narrows:\n    permissions:\n      contents: read',
      '  drops:\n    permissions: {}',
      '  widens:\n    permissions:\n      issues: write',
    ].join('\n');
    const writing = {
      name: 'writing.yml',
      text: `permissions:\n  contents: write\njobs:\n${jobs}`,
    };
    const reading = { name: 'reading.yml', text: `permissions:\n  contents: read\njobs:\n${jobs}` };
    expect(writingJobs([writing, reading]).map(({ where }) => where)).toEqual([
      'writing.yml inherits',
      'writing.yml widens',
      'reading.yml widens',
    ]);
  });

  it('run no install scripts in a job that may write to the repository', () => {
    const writing = writingJobs();
    expect(writing.map(({ where }) => where)).toContain('pages.yml update');
    for (const { where, body } of writing) {
      for (const [install] of body.matchAll(/npm (ci|install)\b[^\n]*/g)) {
        expect(install, where).toContain('--ignore-scripts');
      }
    }
  });
});

describe('Dependabot', () => {
  it('waits a few days before offering a new release, for both the packages and the actions', () => {
    const config = code(readFileSync(join(root, '.github/dependabot.yml'), 'utf8'));
    const ecosystems = config.split(/^ {2}- package-ecosystem: /m).slice(1);
    expect(ecosystems.map((block) => block.split('\n')[0])).toEqual(['npm', 'github-actions']);
    for (const block of ecosystems) {
      expect(block).toMatch(/^ {4}cooldown:\n {6}default-days: 5$/m);
    }
  });
});
