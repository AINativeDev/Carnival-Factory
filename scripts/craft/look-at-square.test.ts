import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import type { ResolveFnOutput, ResolveHookContext } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { inflateSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import type { NorthPoleSquare, SquarePointer } from '../../src/northpole/square';
import {
  framesUpTo,
  lookOf,
  pictureOf,
  pointerOf,
  squareFile,
  withTypeScript,
  type Look,
} from './look-at-square';

describe('lookOf', () => {
  it('reads the folder, the file, the time, the pointer, the taps and the size', () => {
    expect(
      lookOf(['carnival/booths/a', 'a.png', '2500', '0.25,1', '--tap=0,2500', '--size=80']),
    ).toEqual({
      folder: 'carnival/booths/a',
      out: 'a.png',
      time: 2500,
      size: 80,
      at: [0.25, 1],
      taps: [0, 2500],
    });
  });

  it('draws at a second in, 480 pixels across, with no pointer, unless told', () => {
    expect(lookOf(['--size=8', 'f', 'o.png'])).toEqual({
      folder: 'f',
      out: 'o.png',
      time: 1000,
      size: 8,
      at: undefined,
      taps: [],
    });
    expect(lookOf(['f', 'o.png'])).toMatchObject({ time: 1000, size: 480 });
    expect(lookOf(['f', 'o.png', '0', '0,0', '--size=2000']).size).toBe(2000);
    expect(lookOf(['f', 'o.png', '120000']).time).toBe(120000);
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
      ['f', 'o.png', '-1'],
      ['f', 'o.png', '120001'],
      ['f', 'o.png', '500', '--tap=100'],
      ['f', 'o.png', '500', '0,0', '--tap=501'],
      ['f', 'o.png', '500', '0,0', '--tap=-1'],
      ['f', 'o.png', '500', '0,0', '--tap=soon'],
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

describe('framesUpTo', () => {
  it('gives a frame every sixtieth of a second from nought, the last at the time itself', () => {
    expect(framesUpTo(0)).toEqual([0]);
    expect(framesUpTo(40)).toEqual([0, 1000 / 60, 2000 / 60, 40]);
    expect(framesUpTo(50)).toEqual([0, 1000 / 60, 2000 / 60, 50]);
    expect(framesUpTo(1000)).toHaveLength(61);
  });
});

describe('pointerOf', () => {
  const look: Look = { folder: 'f', out: 'o.png', time: 100, size: 100, at: [0.25, 0.5], taps: [] };

  it('has no pointer unless one was asked for, and hovers it with no taps', () => {
    expect(pointerOf({ ...look, at: undefined }, -1, 0)).toBeUndefined();
    expect(pointerOf(look, -1, 0)).toEqual({ x: 25, y: 50, down: false, presses: 0 });
  });

  it('presses on the frame each tap falls in, after the one before', () => {
    const tapping = { ...look, taps: [0, 20, 20, 50] };
    expect(pointerOf(tapping, -1, 0)).toMatchObject({ down: true, presses: 1 });
    expect(pointerOf(tapping, 0, 10)).toMatchObject({ down: false, presses: 0 });
    expect(pointerOf(tapping, 10, 20)).toMatchObject({ down: true, presses: 2 });
    expect(pointerOf(tapping, 40, 50)).toMatchObject({ presses: 1 });
  });
});

/** A PNG's pixel rows, each after its filter byte. */
function rowsOf(png: Buffer): Buffer {
  const at = png.indexOf('IDAT') + 4;
  return inflateSync(png.subarray(at, at + png.readUInt32BE(at - 8)));
}

describe('pictureOf', () => {
  const seen: unknown[][] = [];
  const square: NorthPoleSquare = {
    id: 'test',
    name: 'Test',
    description: 'A test square.',
    draw: (ctx, size, time, pointer?: SquarePointer) => {
      seen.push([size, time, pointer]);
      ctx.globalAlpha *= 1;
      ctx.fillStyle = '#ff0000';
      ctx.fillRect(0, 0, size / 2, size);
    },
  };
  const look: Look = { folder: 'f', out: 'o.png', time: 0, size: 4, at: undefined, taps: [] };

  it('draws the square at the size asked, and writes its last frame as a PNG', () => {
    const png = pictureOf(square, look);
    expect(seen.at(-1)).toEqual([4, 0, undefined]);
    expect(png.readUInt32BE(16)).toBe(4);
    expect([...rowsOf(png).subarray(0, 17)]).toEqual([
      0, 255, 0, 0, 255, 255, 0, 0, 255, 0, 0, 0, 0, 0, 0, 0, 0,
    ]);
  });

  it('draws every frame up to the time, with the pointer over it and the taps when they fall', () => {
    seen.length = 0;
    pictureOf(square, { ...look, time: 40, size: 100, at: [0.25, 0.5], taps: [20] });
    expect(seen.map(([, time]) => time)).toEqual([0, 1000 / 60, 2000 / 60, 40]);
    expect(seen.map(([, , pointer]) => (pointer as SquarePointer).presses)).toEqual([0, 0, 1, 0]);
    expect(seen.at(-1)).toEqual([100, 40, { x: 25, y: 50, down: false, presses: 0 }]);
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
