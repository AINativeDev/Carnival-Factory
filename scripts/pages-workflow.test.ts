import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * The deploy's wiring (docs/adr/0079-the-deploy-trusts-only-its-own-state.md):
 * it takes gh-pages as it left it or not at all, keeps nothing under previews/
 * it didn't put there this run, and publishes a pull request's preview only
 * once the ownership rule passes for it. pages-state.ts's own tests cover the
 * decisions; these keep the workflow from drifting away from them.
 */
const workflow = readFileSync(
  join(import.meta.dirname, '..', '.github/workflows/pages.yml'),
  'utf8',
)
  .split('\n')
  .filter((line) => !line.trim().startsWith('#'))
  .join('\n');
/** Where in the workflow `text` first appears, failing when it doesn't. */
const at = (text: string) => {
  const index = workflow.indexOf(text);
  expect(index, text).toBeGreaterThan(-1);
  return index;
};

describe('the deploy workflow', () => {
  it('checks who last pushed gh-pages before it builds on what is there', () => {
    const trust = at('verdict=$(node main/scripts/pages-state.ts trust "$head")');
    expect(trust).toBeGreaterThan(at('clone --depth 1 --branch gh-pages'));
    expect(trust).toBeLessThan(at('name: Read every square'));
  });

  it('drops the published state only on a clear answer that someone else pushed it', () => {
    const untrusted = at('untrusted)');
    const wipe = at(
      'rm -rf site/previews site/assets site/assets-kept.txt site/square-history.json',
    );
    // The wipe sits in the untrusted branch alone; any other answer stops the deploy.
    expect(wipe).toBeGreaterThan(untrusted);
    const otherwise = workflow.indexOf('*)', wipe);
    expect(otherwise).toBeGreaterThan(wipe);
    expect(workflow.slice(wipe, otherwise)).toContain(';;');
    expect(workflow.slice(otherwise, otherwise + 300)).toContain('exit 1');
    expect(workflow.match(/rm -rf site\/previews site\/assets/g)).toHaveLength(1);
  });

  it('cleans the list of kept assets before it trusts a line of it', () => {
    expect(at('node scripts/pages-state.ts kept')).toBeLessThan(at('cp -R dist/. ../site/'));
  });

  it('keeps nothing under previews but pull requests’ own folders, and rewrites every closed one', () => {
    expect(workflow).toContain(
      '=~ ^pr-[0-9]+$ && -d "$entry" && ! -L "$entry" ]] || rm -rf "$entry"',
    );
    expect(workflow).not.toContain('closed.txt" ] && continue');
  });

  it('publishes a preview only once the ownership rule passes, by main’s own code', () => {
    const rule = at('node main/scripts/check-booth-ownership.ts');
    const download = at('gh run download "$run" --name preview');
    expect(rule).toBeLessThan(download);
    // Failing the rule skips the download: the loop moves on to the next pull request.
    expect(workflow.slice(rule, download)).toContain('continue\n            fi');
  });

  it('keeps a preview only when this workflow recorded that the rule passed for that commit', () => {
    expect(workflow).toContain('[ "$(cat "$dir/.preview-owned" 2>/dev/null)" = "$sha" ]');
    expect(at('echo "$sha" > "$dir/.preview-owned"')).toBeGreaterThan(
      at('gh run download "$run" --name preview'),
    );
  });

  it('publishes nothing when the pull request moved on while the rule was read', () => {
    const rule = at('node main/scripts/check-booth-ownership.ts');
    const still = at(
      '[ "$(gh pr view "$number" --json headRefOid --jq .headRefOid)" = "$sha" ] || continue',
    );
    expect(still).toBeGreaterThan(rule);
    expect(still).toBeLessThan(at('gh run download "$run" --name preview'));
  });
});
