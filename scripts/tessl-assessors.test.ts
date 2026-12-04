import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ACTIONS_BOT } from './ticket-edits.ts';

/**
 * How tessl.json wires the assessment by consensus
 * (docs/adr/0082-assessed-by-consensus.md): every event that starts one
 * assessor starts the other, each assessor is a different maker's model with
 * an environment of its own, and a request's builder starts only on the label
 * the Assessment workflow adds.
 */
interface Action {
  agent: string;
  model: string;
  environment?: string;
  skill: string;
  concurrency?: { keys: { key: string }[] };
}
interface Trigger {
  on: string[];
  when: Record<string, unknown>;
  action: { use: string; inputs?: Record<string, string> };
}
const tessl = JSON.parse(readFileSync(join(import.meta.dirname, '..', 'tessl.json'), 'utf8')) as {
  actions: Record<string, Action>;
  triggers: Record<string, Trigger>;
};
const assessors = JSON.parse(readFileSync(join(import.meta.dirname, 'assessors.json'), 'utf8')) as {
  name: string;
}[];
/** An action by name: a Map, so a name that isn't there reads as undefined. */
const actions = new Map(Object.entries(tessl.actions));
const triggers = new Map(Object.entries(tessl.triggers));
const FIRST = 'assess-booth-request';
const SECOND = 'assess-booth-request-openai';
const startsOf = (use: string) =>
  Object.entries(tessl.triggers)
    .filter(([, trigger]) => trigger.action.use === use)
    .map(([name, { on, when, action }]) => ({ name, on, when, inputs: action.inputs }));

describe('the two assessors', () => {
  it('run the same skill on models from different makers', () => {
    const [first, second] = [actions.get(FIRST), actions.get(SECOND)];
    expect(second?.skill).toBe(first?.skill);
    expect([first?.agent, second?.agent]).toEqual(['claude', 'codex']);
    expect(first?.model).toMatch(/^claude-/);
    expect(second?.model).toMatch(/^gpt-/);
  });

  it('each have an environment nobody else uses, named for an assessor the repository lists', () => {
    const environments = [FIRST, SECOND].map((name) => actions.get(name)?.environment);
    expect(environments).toEqual(assessors.map(({ name }) => `carnival-assessor-${name}`));
    for (const [name, action] of Object.entries(tessl.actions))
      if (name !== FIRST && name !== SECOND) expect(environments).not.toContain(action.environment);
  });

  it('are started by the same events with the same conditions', () => {
    const second = startsOf(SECOND).map((start) => ({
      ...start,
      name: start.name.replace(/-openai$/, ''),
    }));
    expect(second).toEqual(startsOf(FIRST));
    expect(second.map(({ name }) => name)).toEqual([
      'assess-booth-request-opened',
      'assess-level-request-opened',
      'assess-booth-request-edited',
      'assess-level-request-edited',
      'assess-booth-request-replied',
    ]);
  });

  it('never run twice at once on one request, yet never wait for each other', () => {
    const keys = [FIRST, SECOND].map((name) =>
      actions.get(name)?.concurrency?.keys.map(({ key }) => key),
    );
    expect(keys).toEqual([
      ['assess-booth-request:github-issue:{{ inputs.GITHUB_ISSUE_NUMBER }}'],
      ['assess-booth-request-openai:github-issue:{{ inputs.GITHUB_ISSUE_NUMBER }}'],
    ]);
  });

  it('are started only by a person, and only for an open request once it has been opened', () => {
    for (const { name, on, when } of startsOf(FIRST)) {
      expect(when['event.sender.type'], name).toBe('User');
      if (!on.includes('github:issues.opened'))
        expect(when['event.issue.state'], name).toBe('open');
    }
  });
});

describe('a request’s builder', () => {
  it.each(['implement-after-assessment', 'implement-level-after-assessment'])(
    'starts for %s only when GitHub Actions’ own bot adds tessl',
    (name) => {
      const when = triggers.get(name)?.when;
      expect(when?.['event.label.name']).toBe('tessl');
      expect(when?.['event.sender.id']).toEqual({ in: [ACTIONS_BOT] });
    },
  );

  it('is never started by the Tessl App’s own label, which any agent that may write issues can add', () => {
    const byApp = Object.entries(tessl.triggers)
      .filter(([, trigger]) => JSON.stringify(trigger.when).includes('github.tesslApp.userId'))
      .map(([name]) => name);
    expect(byApp).toEqual([]);
  });
});
