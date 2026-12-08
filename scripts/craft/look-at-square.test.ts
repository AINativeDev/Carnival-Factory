import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import type { ResolveFnOutput, ResolveHookContext } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { inflateSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import type { NorthPoleSquare, SquarePointer } from '../../src/northpole/square';
import { lookOf, pictureOf, squareFile, withTypeScript } from './look-at-square';

describe('lookOf', () => {
  it('reads the folder, the file, the time, the pointer and the size', () => {
    expect(lookOf(['carnival/booths/a', 'a.png', '2500', '0.25,1', '--size=80'])).toEqual({
      folder: 'carnival/booths/a',
      out: 'a.png',
      time: 2500,
      size: 80,
      at: [0.25, 1],
    });
  });

  it('draws at a second in, 480 pixels across, with no pointer, unless told', () => {
    expect(lookOf(['--size=8', 'f', 'o.png'])).toEqual({
      folder: 'f',
      out: 'o.png',
      time: 1000,
      size: 8,
      at: undefined,
    });
    expect(lookOf(['f', 'o.png'])).toMatchObject({ time: 1000, size: 480 });
    expect(lookOf(['f', 'o.png', '0', '0,0', '--size=2000']).size).toBe(2000);
  });

  it('says how to call it for anything it cannot read', () => {
    for (const args of [
      [],
      ['f'],
      ['f', 'o.png', 'soon'],
      ['f', 'o.png', '0', '0.5'],
      ['f', 'o.png', '0', '0.5,0.5,0.5'],
      ['f', 'o.png', '0', '1.5,0'],
      ['f', 'o.png', '0', '0,-0.1'],
      ['f', 'o.png', '0', 'x,0'],
      ['f', 'o.png', '--size=7'],
      ['f', 'o.png', '--size=2001'],
      ['f', 'o.png', '--size=80.5'],
    ])
      expect(() => lookOf(args)).toThrow(
        /^Usage: node scripts\/craft\/look-at-square.ts <square folder>/,
      );
  });
});

describe('squareFile', () => {
  it("finds a booth's, an attraction's or a level square's drawing", () => {
    expect(squareFile('carnival/booths/jedi4ever')).toBe(
      join('carnival/booths/jedi4ever', 'booth.ts'),
    );
    expect(squareFile('carnival/attractions/ferris-wheel')).toMatch(/attraction\.ts$/);
    expect(squareFile('carnival/levels/jedi4ever/squares/cocoa-hut')).toMatch(/square\.ts$/);
    expect(squareFile('carnival/attractions/snowball-toss')).toMatch(/attraction\.ts$/);
  });

  it('says what is missing from a folder with no drawing', () => {
    const empty = mkdtempSync(join(tmpdir(), 'square-'));
    const unbuilt = join(empty, 'booths', 'someone');
    mkdirSync(unbuilt, { recursive: true });
    writeFileSync(join(unbuilt, 'square.ts'), 'export {};\n');
    for (const folder of [empty, unbuilt])
      expect(() => squareFile(folder)).toThrow(
        `${folder} is not a booth's, an attraction's or a level square's folder.`,
      );
  });
});

describe('pictureOf', () => {
  const seen: unknown[] = [];
  const square: NorthPoleSquare = {
    id: 'test',
    name: 'Test',
    description: 'A test square.',
    draw: (ctx, size, time, pointer?: SquarePointer) => {
      seen.push([size, time, pointer]);
      ctx.fillStyle = '#ff0000';
      ctx.fillRect(0, 0, size / 2, size);
    },
  };

  it('draws the square at the time and size asked, and writes it as a PNG', () => {
    const png = pictureOf(square, {
      folder: 'f',
      out: 'o.png',
      time: 1500,
      size: 4,
      at: undefined,
    });
    expect(seen.at(-1)).toEqual([4, 1500, undefined]);
    expect(png.readUInt32BE(16)).toBe(4);
    const at = png.indexOf('IDAT') + 4;
    const rows = inflateSync(png.subarray(at, at + png.readUInt32BE(at - 8)));
    expect([...rows.subarray(0, 17)]).toEqual([
      0, 255, 0, 0, 255, 255, 0, 0, 255, 0, 0, 0, 0, 0, 0, 0, 0,
    ]);
  });

  it('puts the pointer where it was asked, held down with one tap', () => {
    pictureOf(square, { folder: 'f', out: 'o.png', time: 0, size: 100, at: [0.25, 0.5] });
    expect(seen.at(-1)).toEqual([100, 0, { x: 25, y: 50, down: true, presses: 1 }]);
  });
});

describe('withTypeScript', () => {
  const context = {} as ResolveHookContext;
  const found = (specifier: string): ResolveFnOutput => {
    if (specifier.endsWith('.ts') || !specifier.startsWith('.'))
      return { url: `file:///${specifier}` };
    throw new Error(`Cannot find ${specifier}`);
  };

  it('finds an import as written, or with .ts added when it leaves it off', () => {
    expect(withTypeScript('node:fs', context, found).url).toBe('file:///node:fs');
    expect(withTypeScript('./sky.ts', context, found).url).toBe('file:///./sky.ts');
    expect(withTypeScript('./sky', context, found).url).toBe('file:///./sky.ts');
  });

  it('passes on what it still cannot find', () => {
    const missing = () => {
      throw new Error('missing');
    };
    expect(() => withTypeScript('./sky', context, missing)).toThrow('missing');
    expect(() =>
      withTypeScript('./sky.ts', context, (specifier) =>
        specifier.endsWith('.ts.ts') ? { url: 'x' } : missing(),
      ),
    ).toThrow('missing');
    expect(() =>
      withTypeScript('sky', context, (specifier) =>
        specifier === 'sky.ts' ? { url: 'x' } : missing(),
      ),
    ).toThrow('missing');
  });
});
