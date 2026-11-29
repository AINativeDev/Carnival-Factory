import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Which builder an issue labelled tessl reaches (tessl.json). The booth
 * builder writes only inside a participant's booth folder, so it may only
 * take booth requests: a ticket the Tessl App files for anything else, such as
 * one from Turn findings into tickets, must never reach it.
 */
const tessl = JSON.parse(readFileSync(join(import.meta.dirname, '..', 'tessl.json'), 'utf8')) as {
  triggers: Record<string, { when: Record<string, unknown>; action: { use: string } }>;
};

/** The triggers whose action is `use`, with their conditions. */
const triggersFor = (use: string) =>
  Object.entries(tessl.triggers).filter(([, trigger]) => trigger.action.use === use);

describe('the booth builder', () => {
  it('is reached only by issues labelled booth-request', () => {
    const into = triggersFor('implement-booth');
    expect(into.map(([name]) => name).sort()).toEqual([
      'implement-after-assessment',
      'implement-booth-by-maintainer',
    ]);
    for (const [, trigger] of into)
      expect(trigger.when['event.issue.labels.*.name']).toEqual({
        any: { equals: 'booth-request' },
      });
  });

  it('is never what the level builder or the general builder are reached by', () => {
    expect(triggersFor('implement-level').map(([name]) => name)).toEqual([
      'implement-level-after-assessment',
    ]);
    const general = triggersFor('implement').find(([name]) => name === 'implement')?.[1];
    expect(general?.when['event.issue.labels.*.name']).toEqual({
      none: { equals: 'booth-request' },
    });
  });
});
