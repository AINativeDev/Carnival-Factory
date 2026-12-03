import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * The repository's Actions policy, as .github/actions-policy.json records it
 * (docs/adr/0083-pull-request-target-by-policy.md). GitHub blocks
 * `pull_request_target` on a public repository unless a policy allows it, and
 * a workflow the policy doesn't cover, or an event it doesn't list, fails
 * before it starts, on the live repository only. These tests fail first, on
 * the pull request that would cause it.
 */
const root = join(import.meta.dirname, '..');
const dir = join(root, '.github/workflows');
const policy = JSON.parse(readFileSync(join(root, '.github/actions-policy.json'), 'utf8')) as {
  enforcement: string;
  conditions: { workflow_path: { include: string[]; exclude: string[] } };
  rules: { type: string; parameters: { allowed_events?: string[] } }[];
};
const covered = policy.conditions.workflow_path.include;
const allowed = policy.rules.flatMap((rule) => rule.parameters.allowed_events ?? []);

/** A workflow's text without its comment lines: what it runs, not what it says. */
const code = (text: string) =>
  text
    .split('\n')
    .filter((line) => !line.trim().startsWith('#'))
    .join('\n');
/** The events a workflow starts on: the keys of its `on:` block. */
function eventsOf(text: string): string[] {
  const block = /^on:\n((?: .*\n|\n)+)/m.exec(text)?.[1] ?? '';
  return [...block.matchAll(/^ {2}([a-z_]+):/gm)].map(([, event = '']) => event);
}
const workflows = readdirSync(dir)
  .filter((name) => /\.ya?ml$/.test(name))
  .map((name) => {
    const text = code(readFileSync(join(dir, name), 'utf8'));
    return { path: `.github/workflows/${name}`, text, events: eventsOf(text) };
  });
const onTarget = workflows.filter(({ events }) => events.includes('pull_request_target'));

describe('the Actions policy', () => {
  it('is one active rule on events, for named workflow files and no patterns', () => {
    expect(policy.enforcement).toBe('active');
    expect(policy.rules.map(({ type }) => type)).toEqual(['restrict_action_events']);
    expect(policy.conditions.workflow_path.exclude).toEqual([]);
    for (const path of covered) expect(path).toMatch(/^\.github\/workflows\/[\w-]+\.yml$/);
    expect(allowed).toContain('pull_request_target');
  });

  it('reads every workflow’s events', () => {
    expect(workflows.length).toBeGreaterThan(10);
    for (const { path, events } of workflows) expect(events.length, path).toBeGreaterThan(0);
  });

  it('covers exactly the workflows that start on pull_request_target', () => {
    expect(onTarget.map(({ path }) => path).sort()).toEqual([...covered].sort());
  });

  it('allows every event a covered workflow starts on, or it would no longer start', () => {
    for (const { path, events } of onTarget)
      for (const event of events) expect(allowed, `${path}: ${event}`).toContain(event);
  });
});

describe('a workflow that starts on pull_request_target', () => {
  it('never checks out the pull request’s code: it runs the default branch’s own', () => {
    for (const { path, text } of onTarget) {
      for (const [, ref = ''] of text.matchAll(/^\s+ref: (.*)$/gm))
        expect(ref, path).toBe('${{ github.event.repository.default_branch }}');
      expect(text, path).not.toContain('allow-unsafe-pr-checkout');
      expect(text, path).not.toMatch(/refs\/pull\//);
    }
  });

  it('keeps the token out of every checkout it makes', () => {
    for (const { path, text } of onTarget) {
      const checkouts = text.split(/uses: actions\/checkout@/).slice(1);
      for (const checkout of checkouts)
        expect(checkout.split(/\n\s+- /)[0], path).toContain('persist-credentials: false');
    }
  });
});
