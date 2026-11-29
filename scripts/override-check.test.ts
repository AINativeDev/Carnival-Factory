import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { CLEANUP_TITLE, cleanupIssue, dependentsOf, removable } from './override-check';

const lock = {
  '': { dependencies: { eslint: '^10.0.0' } },
  'node_modules/eslint': { dependencies: { minimatch: '^10.2.5' } },
  'node_modules/@stryker-mutator/core': { dependencies: { minimatch: '~10.2.4' } },
  'node_modules/markdownlint': { optionalDependencies: { katex: '^0.19.0' } },
  'node_modules/plugin': { peerDependencies: { katex: '>=0.18.0' } },
  'node_modules/typed-rest-client': { dependencies: { qs: '6.15.1' } },
  'node_modules/git-thing': { dependencies: { left: 'github:o/left' } },
};
const RUN = 'https://github.com/o/r/actions/runs/1';

describe('who pulls a package in', () => {
  it('is every lock entry that declares it, as a dependency, an optional or a peer one', () => {
    expect(dependentsOf(lock, 'katex')).toEqual([
      { path: 'node_modules/markdownlint', range: '^0.19.0' },
      { path: 'node_modules/plugin', range: '>=0.18.0' },
    ]);
    expect(dependentsOf(lock, 'eslint')).toEqual([{ path: '(this project)', range: '^10.0.0' }]);
    expect(dependentsOf(lock, 'nothing')).toEqual([]);
  });
});

describe('an override that can go', () => {
  it('is one every package pulling it in now accepts on its own', () => {
    const found = removable({ katex: '^0.19.1', minimatch: '^11.0.9', qs: '^6.17.1' }, lock);
    expect(found.map(({ name }) => name)).toEqual(['katex']);
  });

  it('stays while any one package still needs the old version', () => {
    const mixed = {
      ...lock,
      'node_modules/new-eslint': { dependencies: { minimatch: '^11.0.0' } },
    };
    expect(removable({ minimatch: '^11.0.9' }, mixed)).toEqual([]);
    const caughtUp = {
      'node_modules/eslint': { dependencies: { minimatch: '^11.0.0' } },
      'node_modules/@stryker-mutator/core': { dependencies: { minimatch: '>=11' } },
    };
    expect(removable({ minimatch: '^11.0.9' }, caughtUp).map(({ name }) => name)).toEqual([
      'minimatch',
    ]);
  });

  it('stays when nothing pulls it in, a range is unreadable, or it pins a nested override', () => {
    expect(removable({ unused: '^1.0.0' }, lock)).toEqual([]);
    expect(removable({ left: '^1.0.0' }, lock)).toEqual([]);
    expect(removable({ eslint: { minimatch: '^11.0.9' } }, lock)).toEqual([]);
  });

  it('comes in name order', () => {
    const both = {
      'node_modules/a': { dependencies: { zed: '^2.0.0', alpha: '^1.0.0' } },
    };
    expect(removable({ zed: '^2.1.0', alpha: '^1.1.0' }, both).map(({ name }) => name)).toEqual([
      'alpha',
      'zed',
    ]);
  });
});

describe('the cleanup issue', () => {
  it('is nothing when every override is still needed', () => {
    expect(cleanupIssue([], RUN)).toBeUndefined();
  });

  it('reads exactly so: what to do, each override, who accepts what, and the run', () => {
    const found = removable({ katex: '^0.19.1' }, lock);
    expect(cleanupIssue(found, RUN)).toBe(
      [
        'The weekly maintenance run found overrides in `package.json` that every package pulling them in now accepts on its own (docs/adr/0067-overrides-for-dev-tool-advisories.md). Remove each from `overrides`, run `npm install`, and check that `npm audit` still finds nothing and `npm run check` and `npm run build` pass.',
        '',
        '### `katex`, overridden to `^0.19.1`',
        '',
        '- `node_modules/markdownlint` accepts `^0.19.0`',
        '- `node_modules/plugin` accepts `>=0.18.0`',
        '',
        `The run: ${RUN}`,
      ].join('\n'),
    );
  });

  it('keeps one title, so a later run finds the same issue', () => {
    expect(CLEANUP_TITLE).toBe('Overrides that can go');
  });
});

describe('the weekly maintenance run', () => {
  const read = (path: string) => readFileSync(join(import.meta.dirname, '..', path), 'utf8');
  const workflow = read('.github/workflows/maintenance.yml');
  const tessl = JSON.parse(read('tessl.json')) as {
    triggers: Record<
      string,
      { on: string[]; when: Record<string, unknown>; action: { use: string } }
    >;
  };

  it('files one ticket with the title the script gives it, and updates it rather than repeating it', () => {
    expect(workflow).toContain("cron: '0 4 * * 1'");
    expect(workflow).toContain(`--title '${CLEANUP_TITLE}'`);
    expect(workflow).toContain('gh issue list --label override-cleanup --state open');
    expect(workflow.indexOf('--add-label override-cleanup')).toBeLessThan(
      workflow.indexOf('--add-label tessl'),
    );
  });

  it("starts the implement loop only for GitHub Actions' own bot, by its numeric id, on that ticket", () => {
    const trigger = Object.entries(tessl.triggers).find(
      ([name]) => name === 'implement-override-cleanup',
    )?.[1];
    expect(trigger?.on).toEqual(['github:issues.labeled']);
    expect(trigger?.when).toEqual({
      'event.label.name': 'tessl',
      'event.sender.id': { in: [41898282] },
      'event.issue.labels.*.name': { any: { equals: 'override-cleanup' } },
    });
    expect(trigger?.action.use).toBe('implement');
  });
});
