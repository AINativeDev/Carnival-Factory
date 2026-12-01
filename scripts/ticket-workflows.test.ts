import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// A workflow that hands an issue to the implement loop does it only through
// scripts/ticket-handoff.ts, which survives a run stopping halfway and new
// work arriving later (docs/adr/0073-ticket-handoff.md). Adding the tessl
// label by hand is how the earlier workflows could strand an issue.
const root = join(import.meta.dirname, '..');
const dir = join(root, '.github/workflows');
const workflows = readdirSync(dir)
  .filter((name) => name.endsWith('.yml'))
  .map((name) => ({ name, text: readFileSync(join(dir, name), 'utf8') }));

interface Trigger {
  when?: Record<string, unknown>;
}
const triggers = Object.values(
  (JSON.parse(readFileSync(join(root, 'tessl.json'), 'utf8')) as { triggers: object }).triggers,
) as unknown[];

/** The kind labels of the triggers GitHub Actions' own bot starts by adding tessl. */
const kinds = triggers
  .filter((trigger): trigger is Trigger => typeof trigger === 'object' && trigger !== null)
  .filter((trigger) => JSON.stringify(trigger.when?.['event.sender.id']) === '{"in":[41898282]}')
  .map((trigger) => JSON.stringify(trigger.when?.['event.issue.labels.*.name']))
  .map((kind) => /"equals":"([^"]+)"/.exec(kind)?.[1]);

describe('workflows that file work for the factory', () => {
  it('never add the tessl label themselves', () => {
    for (const { name, text } of workflows) {
      expect(text, name).not.toMatch(/--(add-)?label[ =]['"]?tessl\b/);
    }
  });

  it('hand over every kind the implement triggers start on through the handoff script', () => {
    expect(kinds).toEqual(['mutation-debt', 'override-cleanup', 'tessl-docs']);
    for (const kind of kinds) {
      const filed = workflows.some(({ text }) =>
        text.includes(`node scripts/ticket-handoff.ts ${kind ?? ''} `),
      );
      expect(filed, kind).toBe(true);
    }
  });
});
