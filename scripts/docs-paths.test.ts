import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { namedPaths } from './docs-paths';

describe('namedPaths', () => {
  it('finds repository paths in backticks, not patterns or other code', () => {
    const doc =
      'See `src/northpole/world.ts`, `carnival/booths/<login>/`, `docs/specs/`, `npm run check` and `src/*.ts`.';
    expect(namedPaths(doc)).toEqual(['docs/specs', 'src/northpole/world.ts']);
  });
});

const root = join(import.meta.dirname, '..');
const docs = [
  'AGENTS.md',
  'README.md',
  ...['docs/specs', 'docs/adr'].flatMap((dir) =>
    readdirSync(join(root, dir)).map((name) => `${dir}/${name}`),
  ),
];

/**
 * A superseded record is history: it keeps naming the files it decided about,
 * even once a later record removed them (docs/adr/README.md).
 */
const superseded = (text: string) => /^- Status: Superseded\b/m.test(text);

describe('the docs name only files that exist', () => {
  it.each(docs)('%s', (doc) => {
    const text = readFileSync(join(root, doc), 'utf8');
    const missing = namedPaths(text).filter((path) => !existsSync(join(root, path)));
    expect(superseded(text) ? [] : missing).toEqual([]);
  });

  it('lets only a superseded record name what is gone', () => {
    expect(superseded('# 1. Old\n\n- Status: Superseded by [2](2.md)\n')).toBe(true);
    expect(superseded('# 1. Kept\n\n- Status: Accepted; partly Superseded by [2](2.md)\n')).toBe(
      false,
    );
  });
});

describe('the ADR index', () => {
  it('lists every decision record', () => {
    const index = readFileSync(join(root, 'docs/adr/README.md'), 'utf8');
    const records = readdirSync(join(root, 'docs/adr')).filter((name) => /^\d{4}-/.test(name));
    expect(records.filter((name) => !index.includes(`(${name})`))).toEqual([]);
  });
});
