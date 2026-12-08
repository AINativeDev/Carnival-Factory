import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// A workflow that hands an issue to the implement loop does it only through
// scripts/ticket-handoff.ts, which survives a run stopping halfway and new
// work arriving later (docs/adr/0074-ticket-handoff.md). Adding the tessl
// label by hand is how the earlier workflows could strand an issue.
const root = join(import.meta.dirname, '..');
const dir = join(root, '.github/workflows');
/** GitHub runs a workflow named either way, so a `.yaml` one is checked too. */
const isWorkflow = (name: string) => /\.ya?ml$/.test(name);
const workflows = readdirSync(dir)
  .filter(isWorkflow)
  .map((name) => ({ name, text: readFileSync(join(dir, name), 'utf8') }));

interface Trigger {
  when?: Record<string, unknown>;
}
const triggers = Object.values(
  (JSON.parse(readFileSync(join(root, 'tessl.json'), 'utf8')) as { triggers: object }).triggers,
) as unknown[];

/** The kind labels of the triggers GitHub Actions' own bot starts by adding tessl. */
const started = triggers
  .filter((trigger): trigger is Trigger => typeof trigger === 'object' && trigger !== null)
  .filter((trigger) => JSON.stringify(trigger.when?.['event.sender.id']) === '{"in":[41898282]}')
  .map((trigger) => JSON.stringify(trigger.when?.['event.issue.labels.*.name']))
  .map((kind) => /"equals":"([^"]+)"/.exec(kind)?.[1]);

/**
 * The two a person files, which no workflow hands over: the Assessment
 * workflow adds tessl to a request once its assessors agree
 * (docs/adr/0082-assessed-by-consensus.md).
 */
const REQUESTS = ['booth-request', 'level-request'];
/** The kinds a workflow files a ticket for. */
const kinds = started.filter((kind) => !REQUESTS.includes(kind ?? ''));

/**
 * Every label a workflow's `gh issue` or `gh pr` create or edit adds, one by
 * one, so `--label kind,tessl` counts, a quoted list keeps the spaces in its
 * labels' names, and a kind such as `tessl-docs`, or a read-only
 * `gh issue list --label tessl`, does not.
 */
function labelsAdded(text: string) {
  const commands = text.match(/gh (?:issue|pr) (?:create|edit)\b(?:\\\n|[^\n])*/g) ?? [];
  return commands.flatMap((command) =>
    [...command.matchAll(/(?<=\s)(?:--(?:add-)?label|-l)[ =](?:'([^']*)'|"([^"]*)"|([^\s'"]+))/g)]
      // Only one of the quoted or bare groups matched; join drops the others.
      .flatMap(([, ...value]) => value.join('').split(',')),
  );
}

describe('the labels a workflow adds', () => {
  it('reads each label of a combined or repeated flag, across continued lines', () => {
    expect(labelsAdded("gh issue create --title t --label 'mutation-debt,tessl'")).toEqual([
      'mutation-debt',
      'tessl',
    ]);
    expect(labelsAdded('gh issue edit "$url" \\\n  --add-label=tessl -l other')).toEqual([
      'tessl',
      'other',
    ]);
    expect(labelsAdded('gh pr create --label tessl')).toEqual(['tessl']);
  });

  it('keeps the spaces inside a quoted label list', () => {
    expect(labelsAdded("gh issue create --label 'needs review,tessl'")).toEqual([
      'needs review',
      'tessl',
    ]);
    expect(labelsAdded('gh issue edit 1 --add-label="good first issue" -l tessl')).toEqual([
      'good first issue',
      'tessl',
    ]);
  });

  it('is a kind label alone, and nothing for queries or removals', () => {
    expect(labelsAdded('gh issue create --label tessl-docs')).toEqual(['tessl-docs']);
    expect(labelsAdded('gh issue list --label tessl')).toEqual([]);
    expect(labelsAdded('gh issue edit 1 --remove-label tessl')).toEqual([]);
  });
});

describe('workflows that file work for the factory', () => {
  it('include a workflow named .yaml as well as .yml', () => {
    expect(['a.yml', 'b.yaml', 'README.md', 'c.yml.bak'].filter(isWorkflow)).toEqual([
      'a.yml',
      'b.yaml',
    ]);
  });

  it('never add the tessl label themselves', () => {
    for (const { name, text } of workflows) {
      expect(labelsAdded(text), name).not.toContain('tessl');
    }
  });

  it('hand over one at a time per kind', () => {
    for (const kind of kinds) {
      const handing = workflows.filter(({ text }) =>
        text.includes(`ticket-handoff.ts ${kind ?? ''} `),
      );
      for (const { name, text } of handing) {
        expect(text, name).toContain(`group: ticket-handoff-${kind ?? ''}\n`);
      }
    }
  });

  it('pass the body on standard input, never as a path the script would open', () => {
    const calls = workflows.flatMap(({ text }) =>
      [...text.matchAll(/node scripts\/ticket-handoff\.ts[^\n]*/g)].map(([call]) => call),
    );
    expect(calls).toHaveLength(4);
    for (const call of calls) {
      expect(call).toMatch(
        /^node scripts\/ticket-handoff\.ts [\w-]+ '[^']+' < "\$RUNNER_TEMP\/\w+\.md"$/,
      );
    }
  });

  it('hand over every kind the implement triggers start on through the handoff script', () => {
    expect(started.filter((kind) => REQUESTS.includes(kind ?? ''))).toEqual(REQUESTS);
    expect(kinds).toEqual(['mutation-debt', 'override-cleanup', 'tessl-docs', 'main-broken']);
    for (const kind of kinds) {
      const filed = workflows.some(({ text }) =>
        text.includes(`node scripts/ticket-handoff.ts ${kind ?? ''} `),
      );
      expect(filed, kind).toBe(true);
    }
  });
});
