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
    // Failing the rule leaves a line saying so, and skips the download.
    const denied = at('if [ "$owned" = no ]; then');
    expect(denied).toBeGreaterThan(rule);
    expect(workflow.slice(denied, download)).toContain('continue\n            fi');
  });

  it('tells the rule failing from the check itself failing, which changes nothing', () => {
    expect(workflow).toContain(`grep -q '^::error ' <<<"$verdict" || continue`);
  });

  it('reads every way the ownership check says no as the rule failing', async () => {
    // Each refusal the check prints must match the deploy's own test for one,
    // or a refused pull request would keep the preview it had.
    const { ownershipVerdict } = await import('./check-booth-ownership.ts');
    const person = { login: 'Ana', id: 1, type: 'User' };
    const factory = { login: 'tessl-app[bot]', id: 2, type: 'Bot' };
    const api = (answers: Record<string, unknown>) => (path: string) =>
      path in answers
        ? Promise.resolve(answers[path])
        : Promise.reject(new Error(`GET ${path} answered HTTP 404`));
    const pull = (user: object, files: object[], body: string | null, changed = files.length) => ({
      'pulls/7': { user, body, changed_files: changed },
      'pulls/7/files?per_page=100&page=1': files,
    });
    const refusals = [
      pull(person, [{ filename: 'src/main.ts' }], null),
      pull(factory, [{ filename: 'src/main.ts' }], null),
      pull(person, [{ filename: 'carnival/booths/ana/booth.ts' }], null, 5000),
      {
        ...pull(factory, [{ filename: 'src/main.ts' }], 'Closes #4'),
        'issues/4': { user: person, state: 'closed', labels: [] },
      },
    ];
    for (const answers of refusals) {
      const verdict = await ownershipVerdict(api(answers) as never, 'o/r', '7');
      expect(verdict.failed).toBe(true);
      expect(verdict.lines.some((line) => /^::error /.test(line))).toBe(true);
    }
  });

  it('keeps a preview only when this workflow recorded that the rule passed for that commit', () => {
    expect(workflow).toContain('[ "$(cat "$dir/.preview-owned" 2>/dev/null)" = "$sha" ]');
    expect(at('echo "$sha" > "$dir/.preview-owned"')).toBeGreaterThan(
      at('gh run download "$run" --name preview'),
    );
  });

  it('reads the pull request’s head before and after the rule, and publishes only when both are this commit', () => {
    const before = at(
      'before=$(gh pr view "$number" --json headRefOid --jq .headRefOid) || continue',
    );
    const rule = at('node main/scripts/check-booth-ownership.ts');
    const after = at(
      'after=$(gh pr view "$number" --json headRefOid --jq .headRefOid) || continue',
    );
    expect(before).toBeLessThan(rule);
    expect(after).toBeGreaterThan(rule);
    expect(workflow).toContain('[ "$before" = "$sha" ] || continue');
    expect(workflow).toContain('[ "$after" = "$sha" ] || continue');
  });

  it('drops a preview that was never checked when its head has no build yet', () => {
    const none = at('if [ -z "$run" ]; then');
    const block = workflow.slice(none, workflow.indexOf('fi\n', none));
    expect(block).toContain('[ -f "$dir/.preview-owned" ] || rm -rf "$dir"');
    expect(block.trimEnd().endsWith('continue')).toBe(true);
  });

  it('drops a preview from before the approval rule when its head has no build yet', () => {
    const none = at('if [ -z "$run" ]; then');
    const block = workflow.slice(none, workflow.indexOf('fi\n', none));
    expect(block).toContain('[ -f "$dir/.preview-cleared" ] || rm -rf "$dir"');
  });

  it('asks whether a code owner must approve first, by main’s own code, once the rule passed', () => {
    const rule = at('node main/scripts/check-booth-ownership.ts');
    const ask = at('node main/scripts/preview-approval.ts) || continue');
    const after = at('after=$(gh pr view "$number"');
    expect(ask).toBeGreaterThan(rule);
    expect(ask).toBeLessThan(after);
    const asked = workflow.slice(workflow.lastIndexOf('if [ "$owned" = yes ]; then', ask), after);
    expect(asked).toContain('PR_NUMBER="$number" HEAD_SHA="$sha"');
    expect(asked).toContain('publish) ;;');
    expect(asked).toContain('wait) approved=no ;;');
    // Any other answer changes nothing, and the next run asks again.
    expect(asked).toContain('*) continue ;;');
  });

  it('says a preview waits for a code owner, and downloads nothing for it', () => {
    const waiting = at('if [ "$approved" = no ]; then');
    const download = at('gh run download "$run" --name preview');
    expect(waiting).toBeLessThan(download);
    const block = workflow.slice(waiting, download);
    expect(block).toContain('a code owner has to approve it first');
    expect(block).toContain('continue\n            fi');
    expect(block).not.toContain('.preview-');
  });

  it('keeps a preview only with its own record that the approval rule let that commit through', () => {
    expect(workflow).toContain('[ "$(cat "$dir/.preview-cleared" 2>/dev/null)" = "$sha" ]');
    expect(at('echo "$sha" > "$dir/.preview-cleared"')).toBeGreaterThan(
      at('gh run download "$run" --name preview'),
    );
  });

  it('runs again when a review changes, so an approval publishes the preview', () => {
    expect(workflow).toContain('workflows: [CI, Preview build, Merge policy wake]');
    expect(workflow).toContain("github.event.workflow_run.name == 'Merge policy wake' ||");
  });

  it('touches no checked preview until the rule and both lookups are in', () => {
    const loop = at('[ "$after" = "$sha" ] || continue');
    const remove = workflow.indexOf('rm -rf "$dir"', loop);
    expect(remove).toBeGreaterThan(loop);
    expect(workflow.slice(loop, remove)).not.toContain('gh ');
  });
});
