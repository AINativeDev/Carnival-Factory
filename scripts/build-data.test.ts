import { cpSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { squareCraft, squareNames } from './build-data';

const root = join(import.meta.dirname, '..');

describe('the data a build bakes into the page', () => {
  it("knows every square's craft badges, from the repository itself", () => {
    // Three of the repository's own squares, copied as they are: reading every
    // square parses all their code, which grows with each booth that merges and
    // ran past the test's time limit on main (#460).
    const at = mkdtempSync(join(tmpdir(), 'square-craft-'));
    for (const folder of [
      'carnival/booths/jedi4ever',
      'carnival/attractions/ferris-wheel',
      'carnival/levels/jedi4ever/squares/cocoa-hut',
      'carnival/levels/jedi4ever/README.md',
    ])
      cpSync(join(root, folder), join(at, folder), { recursive: true });
    const craft = squareCraft(at);
    expect(Object.keys(craft).sort()).toEqual([
      'attraction/ferris-wheel',
      'booth/jedi4ever',
      'level/jedi4ever/cocoa-hut',
    ]);
    expect(craft['attraction/ferris-wheel']).toContain('small-files');
    expect(craft['booth/jedi4ever']).toContain('tested');
    expect(craft['level/jedi4ever/cocoa-hut']).toContain('documented');
  });
});

describe('squareNames', () => {
  it("reads each square's name, capped, and skips a folder with no square or no name", () => {
    const at = mkdtempSync(join(tmpdir(), 'square-names-'));
    const square = (kind: string, id: string, source?: string) => {
      mkdirSync(join(at, 'carnival', `${kind}s`, id), { recursive: true });
      if (source !== undefined)
        writeFileSync(join(at, 'carnival', `${kind}s`, id, `${kind}.ts`), source);
    };
    square(
      'booth',
      'ana',
      `const b = { id: 'ana', name: '${'Cocoa'.repeat(20)}', description: '' };`,
    );
    square('booth', 'empty');
    square('attraction', 'nameless', 'export default {};');
    expect(squareNames(at)).toEqual({ 'booth/ana': 'Cocoa'.repeat(16) });
  });
});
