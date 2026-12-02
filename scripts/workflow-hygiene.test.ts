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

  it('run no install scripts in a job that may write to the repository', () => {
    const writing = workflows.flatMap(({ name, text }) => {
      // Permissions set for the whole workflow, above its jobs, reach every job.
      const [above = ''] = text.split(/^jobs:\n/m);
      const everywhere = /: write\b/.test(above);
      return jobsOf(text)
        .filter(({ body }) => everywhere || /: write\b/.test(body))
        .map(({ job, body }) => ({ where: `${name} ${job}`, body }));
    });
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
