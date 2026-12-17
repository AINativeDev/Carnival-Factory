import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { triggersOf } from './workflow-triggers.ts';

/**
 * The deploy's wiring for the live map
 * (docs/adr/0100-the-map-publishes-after-full-ci.md): main is built into the
 * root only once full CI passed on the commit checked out, and otherwise the
 * root stays as published. pages-state.ts's own tests cover the decision;
 * these keep the workflow from drifting away from it.
 */
const workflow = readFileSync(
  join(import.meta.dirname, '..', '.github/workflows/pages.yml'),
  'utf8',
)
  .split('\n')
  .filter((line) => !line.trim().startsWith('#'))
  .join('\n');
const at = (text: string) => {
  const index = workflow.indexOf(text);
  expect(index, text).toBeGreaterThan(-1);
  return index;
};
/** The step called `name`, up to the next step or job. */
const step = (name: string) => {
  const rest = workflow.slice(at(`name: ${name}`));
  return rest.slice(0, rest.search(/\n {6}- |\n {2}\S/));
};
const ROOT_STEPS = [
  "Read every square's history",
  'List the booths being built',
  "Download the booth owners' avatars",
  'Count the season',
  'Build main into the root',
];

describe('the deploy of the live map', () => {
  it('starts when CI finishes, by hand, and never on the push itself', () => {
    expect(triggersOf(workflow)).toEqual([
      'workflow_run',
      'pull_request_target',
      'issues',
      'workflow_dispatch',
    ]);
    expect(workflow).toContain('workflows: [CI, Preview build, Merge policy wake]');
  });

  it('lets in CI’s run only as a success of main’s own push or dispatch', () => {
    const ci = at("github.event.workflow_run.name == 'CI'");
    const clause = workflow.slice(ci, workflow.indexOf('runs-on:', ci));
    expect(clause).toContain("github.event.workflow_run.head_branch == 'main'");
    expect(clause).toContain("github.event.workflow_run.event != 'pull_request'");
    // Both workflows' runs must have passed, in this repository.
    const shared = workflow.slice(at("github.event_name == 'workflow_run' &&"), ci);
    expect(shared).toContain("github.event.workflow_run.conclusion == 'success'");
    expect(shared).toContain(
      'github.event.workflow_run.head_repository.full_name == github.repository',
    );
    expect(clause).toContain(
      "github.event.workflow_run.name == 'Preview build' &&\n         github.event.workflow_run.pull_requests[0].number",
    );
  });

  it('asks whether full CI passed on the very commit it checked out, before building it', () => {
    const ask = step('Publish main only once full CI passed on it');
    expect(ask).toContain('sha=$(git -C main rev-parse HEAD)');
    expect(ask).toContain('verdict=$(node main/scripts/pages-state.ts publish "$sha")');
    expect(ask).toContain('passed)\n              echo "publish=true" >> "$GITHUB_OUTPUT"');
    expect(ask.slice(ask.indexOf('waiting)'), ask.indexOf('*)'))).toContain(
      'echo "publish=false" >> "$GITHUB_OUTPUT"',
    );
    // Any other answer stops the run: nothing is published on a guess.
    const otherwise = ask.slice(ask.indexOf('*)'));
    expect(otherwise).toContain('exit 1');
    expect(at('name: Publish main only once full CI passed on it')).toBeLessThan(
      at("name: Read every square's history"),
    );
    expect(at('name: Publish main only once full CI passed on it')).toBeGreaterThan(
      at('name: Trust gh-pages only as this workflow left it'),
    );
  });

  it('publishes nothing when main waits and gh-pages isn’t as this workflow left it', () => {
    // The root left on an untrusted branch is anyone's, and only a build of main replaces it.
    const trust = step('Trust gh-pages only as this workflow left it');
    expect(workflow).toContain(
      '- id: trust\n        name: Trust gh-pages only as this workflow left it',
    );
    expect(trust).toContain('echo "state=$verdict" >> "$GITHUB_OUTPUT"');
    const ask = step('Publish main only once full CI passed on it');
    expect(ask).toContain('TRUST: ${{ steps.trust.outputs.state }}');
    const waiting = ask.slice(ask.indexOf('waiting)'), ask.indexOf('*)'));
    const refuse = waiting.indexOf('if [ "$TRUST" != trusted ]; then');
    expect(refuse).toBeGreaterThan(-1);
    expect(waiting.slice(refuse, waiting.indexOf('fi', refuse))).toContain('exit 1');
    expect(waiting.indexOf('echo "publish=false"')).toBeGreaterThan(waiting.indexOf('fi', refuse));
  });

  it('gathers main’s data and builds the root only on that answer', () => {
    for (const name of ROOT_STEPS)
      expect(step(name), name).toContain("if: steps.main.outputs.publish == 'true'");
    expect(workflow.match(/npm run build/g)).toHaveLength(1);
    expect(workflow.match(/cp -R dist\/\. \.\.\/site\//g)).toHaveLength(1);
  });

  it('records the commit it published, after the root is replaced', () => {
    const build = step('Build main into the root');
    expect(build.indexOf('echo "$MAIN_SHA" > ../site/main-sha.txt')).toBeGreaterThan(
      build.indexOf('cp -R dist/. ../site/'),
    );
    expect(build).toContain('MAIN_SHA: ${{ steps.main.outputs.sha }}');
    expect(step('Publish main only once full CI passed on it')).toContain(
      'echo "sha=$sha" >> "$GITHUB_OUTPUT"',
    );
  });

  it('still reconciles the previews and publishes when main waits', () => {
    for (const name of [
      'Reconcile the previews with the open pull requests',
      'Commit and push gh-pages',
    ])
      expect(step(name), name).not.toContain('steps.main.outputs.publish');
    // Previews get the published history when this run read none.
    expect(workflow).toContain('[ -f "$history" ] || history=site/square-history.json');
  });
});
