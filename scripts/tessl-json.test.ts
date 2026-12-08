import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Every loop in tessl.json says what it's for, and every action names its
 * group (docs/adr/0070-tessl-json-described-and-grouped.md). A description is
 * Tessl's own field, documentation only, at most 4096 characters; a tag only
 * groups an action's loop. Adding either without one fails the check.
 */
const tessl = JSON.parse(readFileSync(join(import.meta.dirname, '..', 'tessl.json'), 'utf8')) as {
  actions: Record<string, { description?: unknown; tags?: unknown }>;
  triggers: Record<string, { description?: unknown; action: unknown }>;
  loops: Record<string, { actions: Record<string, { description?: unknown; tags?: unknown }> }>;
};

/** Every action in the file: its own, and those of the loops it declares under `loops`. */
const everyAction = [
  ...Object.entries(tessl.actions),
  ...Object.values(tessl.loops).flatMap((loop) => Object.entries(loop.actions)),
];

/** The groups an action belongs to, one each, in the order the file lists them. */
const GROUPS = [
  'booth-requests',
  'levels',
  'pull-request-care',
  'platform-and-maintenance',
  'community',
] as const;

/** Tessl's own limit on a description, and the least that says anything. */
const LONGEST = 4096;
const SHORTEST = 20;

const described = (entry: { description?: unknown }) =>
  typeof entry.description === 'string' &&
  entry.description.trim().length >= SHORTEST &&
  entry.description.length <= LONGEST;

describe('tessl.json', () => {
  it('describes every action, a loop’s included, and every trigger, in a sentence or more, within Tessl’s limit', () => {
    const missing = [
      ...everyAction.filter(([, action]) => !described(action)),
      ...Object.entries(tessl.triggers).filter(([, trigger]) => !described(trigger)),
    ].map(([name]) => name);
    expect(missing).toEqual([]);
  });

  it('puts every action in exactly one group', () => {
    for (const [name, action] of everyAction) {
      const tags = Array.isArray(action.tags) ? (action.tags as unknown[]) : [];
      const groups = tags.filter((tag) => (GROUPS as readonly unknown[]).includes(tag));
      expect(groups, name).toHaveLength(1);
    }
  });

  it('lists the actions group by group, in the order of GROUPS', () => {
    const order = Object.values(tessl.actions).map((action) =>
      GROUPS.findIndex((group) => Array.isArray(action.tags) && action.tags.includes(group)),
    );
    expect(order).toEqual([...order].sort((a, b) => a - b));
  });

  it('keeps Ticket to PR off the community actions, which never build anything', () => {
    for (const action of Object.values(tessl.actions))
      if (Array.isArray(action.tags) && action.tags.includes('community'))
        expect(action.tags).not.toContain('Ticket to PR');
  });

  it("is validated by Tessl's own validator on every change to it", () => {
    const workflow = readFileSync(
      join(import.meta.dirname, '..', '.github/workflows/validate-tessl.yml'),
      'utf8',
    );
    expect(workflow).toContain('- tessl.json');
    // Pinned to a commit, as every action is (scripts/workflow-hygiene.test.ts).
    expect(workflow).toMatch(/uses: tesslio\/setup-tessl@[0-9a-f]{40} # v2/);
    expect(workflow).toContain('run: tessl loop validate');
  });

  // docs/adr/0080-builders-with-less-access.md: only an action that must write
  // to issues, or to the workflows themselves, runs with full write access.
  it('gives full write access only to the actions that need it, and the rest the least', () => {
    const file = JSON.parse(
      readFileSync(join(import.meta.dirname, '..', 'tessl.json'), 'utf8'),
    ) as {
      environment: string;
      actions: Record<string, { environment?: string }>;
    };
    expect(file.environment).toBe('carnival-factory-builders');
    const byEnvironment: Record<string, string[]> = {};
    for (const [name, action] of Object.entries(file.actions))
      (byEnvironment[action.environment ?? file.environment] ??= []).push(name);
    expect(byEnvironment).toEqual({
      // docs/adr/0082-assessed-by-consensus.md: each assessor alone holds its signing key.
      'carnival-assessor-claude': ['assess-booth-request'],
      'carnival-assessor-openai': ['assess-booth-request-openai'],
      'carnival-factory-builders': [
        'implement-booth',
        'assess-booth-risk',
        'implement-level',
        'shepherd',
      ],
      'carnival-factory-env': ['follow-ticket-changes', 'implement', 'welcome-feedback'],
      'carnival-factory-merge-conflict-sweep': ['merge-conflict-sweep'],
    });
  });
});
