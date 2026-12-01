import { describe, expect, it } from 'vitest';
import { drawingOf, fingerprint } from '../test-support/recording-canvas';
import { cogTurn, drawTower, TOWER } from './tower';
import { drawSpot } from './render';
import { PAVILION } from './stall-plan';
import type { NorthPoleSquare } from './square';
import type { Spot } from './world';

const spot: Spot = {
  kind: 'attraction',
  id: 'the-factory',
  number: 9,
  x: 2,
  y: 2,
  w: 2,
  h: 2,
  door: { x: 4, y: 3 },
};
const square = (id: string, tower?: string): NorthPoleSquare => ({
  id,
  name: 'The Factory',
  description: '',
  draw: () => undefined,
  ...(tower
    ? {
        stall: {
          shape: 'shed' as const,
          roof: 'gold' as const,
          landmark: 'tower' as const,
          letters: tower,
        },
      }
    : {}),
});

describe('a tower', () => {
  it('spells TESSL down its front in gold, and still hangs its square at its foot', () => {
    let painted = 0;
    const calls = drawingOf((ctx) => {
      drawTower(ctx, spot, square('the-factory'), () => (painted += 1), 0, 'TESSL');
    });
    const texts = calls.filter(([name]) => name === 'fillText').map(([, text]) => text);
    for (const letter of 'TESSL') expect(texts).toContain(letter);
    expect(texts.some((text) => String(text).startsWith('THE'))).toBe(true);
    expect(painted).toBe(1);
  });

  it('stands taller than any pavilion, so a click anywhere on it opens it', () => {
    let tower = { h: 0 };
    let pavilion = { h: 0 };
    drawingOf((ctx) => {
      tower = drawSpot(ctx, spot, square('the-factory', 'TESSL'), () => undefined, 0);
      pavilion = drawSpot(
        ctx,
        { ...spot, id: 'ferris-wheel' },
        square('ferris-wheel'),
        () => undefined,
        0,
      );
    });
    expect(tower.h).toBeGreaterThan(pavilion.h);
    expect(TOWER.hall + TOWER.tower).toBeGreaterThan(PAVILION.wall + PAVILION.roof);
  });

  it("is an attraction's to ask for: a booth asking for one keeps its stall", () => {
    let booth = { h: 0 };
    let tower = { h: 0 };
    drawingOf((ctx) => {
      booth = drawSpot(
        ctx,
        { ...spot, kind: 'booth', id: 'ana' },
        square('ana', 'ANA'),
        () => undefined,
        0,
      );
      tower = drawSpot(ctx, spot, square('the-factory', 'TESSL'), () => undefined, 0);
    });
    expect(booth.h).toBeLessThan(tower.h);
  });

  it('keeps its building as it was: hall, tower, letters, windows, lights and chimney', () => {
    // Pinned before the roof's cog gave way to the Tessl cube (issue #337): the
    // building's calls, everything before the thing on its roof, must not change.
    const building = (time: number) => {
      const calls = drawingOf((ctx) => {
        drawTower(ctx, spot, square('the-factory'), () => undefined, time, 'TESSL');
      });
      return fingerprint(calls.slice(0, calls.length - 28));
    };
    expect(building(0)).toBe('3877cf6eab3583f3 (716 calls)');
    expect(building(5_000)).toBe('18f0a8c60212c739 (716 calls)');
  });

  it('turns its cog once every twelve seconds', () => {
    expect(cogTurn(0)).toBe(0);
    expect(cogTurn(3_000)).toBeCloseTo(Math.PI / 2);
    expect(cogTurn(12_000)).toBeCloseTo(0);
  });
});
