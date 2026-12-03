import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { checkoutProblems, triggersOf } from './workflow-triggers.ts';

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

const workflows = readdirSync(dir)
  .filter((name) => /\.ya?ml$/.test(name))
  .map((name) => {
    const text = readFileSync(join(dir, name), 'utf8');
    return { path: `.github/workflows/${name}`, text, events: triggersOf(text) };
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

  it('reads every workflow’s events, each written the one way the check can read', () => {
    expect(workflows.length).toBeGreaterThan(10);
    for (const { path, events } of workflows) expect(events.length, path).toBeGreaterThan(0);
  });

  it('finds the event named nowhere in a workflow that doesn’t start on it', () => {
    const others = workflows.filter(({ events }) => !events.includes('pull_request_target'));
    for (const { path, text } of others) expect(text, path).not.toContain('pull_request_target');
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
  it('checks out only this repository’s default branch, by name, and keeps its token out', () => {
    for (const { path, text } of onTarget) expect(checkoutProblems(text), path).toEqual([]);
  });

  it('never fetches a pull request’s code another way', () => {
    for (const { path, text } of onTarget) expect(text, path).not.toMatch(/refs\/pull\//);
  });
});
