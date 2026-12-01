import { describe, expect, it } from 'vitest';
import { drawingOf, fingerprint } from '../test-support/recording-canvas';
import { clickGlobe, stillGlobe, type GlobePlay } from './globe-play';
import { NEON } from './tower-letters';
import { drawSnowGlobe, GLOBE, GLOBE_HEIGHT, GLOBE_MIDDLE } from './snow-globe';
import { drawTower, globeOn, TOWER } from './tower';
import { middle } from './brushes';
import { inset } from './landmark-parts';
import { drawSpot } from './render';
import { PAVILION, standing } from './stall-plan';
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

  // Where the tower's roof is, and so where its snow globe stands: in its middle.
  const roof = middle(inset(spot, 0.55));
  const top = PAVILION.stage + TOWER.hall + TOWER.tower;
  const globe = (time: number, close = false) =>
    drawingOf((ctx) => {
      drawSnowGlobe(ctx, roof.x, roof.y - top, time, close);
    });
  const tower = (time: number, close?: boolean) =>
    drawingOf((ctx) => {
      drawTower(ctx, spot, square('the-factory'), () => undefined, time, 'TESSL', close);
    });

  it('keeps its building as pinned: hall, tower, letters, windows, lights and the chimney on the hall', () => {
    // Pinned when the snow globe took the roof's middle and the chimney moved
    // down onto the hall's roof (issue #337): everything before the globe.
    const building = (time: number) => {
      const calls = tower(time);
      return fingerprint(calls.slice(0, calls.length - globe(time).length));
    };
    expect(building(0)).toMatchInlineSnapshot(`"ee2020b656f9c03a (631 calls)"`);
    expect(building(5_000)).toMatchInlineSnapshot(`"9bcf9fcbf526b067 (631 calls)"`);
  });

  it('stands its snow globe in the middle of the roof, last, over everything else', () => {
    for (const time of [0, 4_000, 9_500]) {
      const ends = globe(time);
      expect(tower(time).slice(-ends.length)).toEqual(ends);
    }
    expect(globe(0)[1]).toEqual(['translate', roof.x, roof.y - top]);
  });

  it('shakes its snow globe harder with someone close', () => {
    const ends = globe(500, true);
    expect(tower(500, true).slice(-ends.length)).toEqual(ends);
    expect(tower(500, true)).not.toEqual(tower(500));
  });

  it('puts the chimney on the hall, beside the tower and clear of it, its smoke drifting away', () => {
    // The tower's corners are 28.8 px either side of its middle, the hall's 51.2.
    const rise = PAVILION.stage + TOWER.hall;
    for (const [door, x, away] of [
      [{ x: 4, y: 3 }, -41.12, -1],
      [{ x: 3, y: 4 }, 41.12, 1],
    ] as const) {
      const calls = drawingOf((ctx) => {
        drawTower(ctx, { ...spot, door }, square('the-factory'), () => undefined, 0, 'TESSL');
      });
      const chimney = calls.find(([name, , , w]) => name === 'fillRect' && w === 9);
      expect(chimney?.[1]).toBeCloseTo(x - 4.5, 5);
      expect(chimney?.[2]).toBeCloseTo(roof.y - rise - 24, 5);
      expect(chimney?.[4]).toBe(24);
      // The first puff rises from its top, and each drifts further away from the tower.
      const puffs = calls.filter(
        ([name, at, , r]) => name === 'arc' && Math.abs(Number(at) - x) < 15 && Number(r) <= 12,
      );
      expect(puffs).toHaveLength(5);
      const first = puffs[0] ?? [];
      expect(first[2]).toBeCloseTo(roof.y - rise - 26, 5);
      const drift = puffs.slice(0, 5).map(([, at]) => (Number(at) - x) * away);
      expect(drift[0]).toBeCloseTo(0, 5);
      for (const along of drift.slice(1)) expect(along).toBeGreaterThan(0);
    }
  });

  it('opens from anywhere up to the top of its globe', () => {
    let box = { y: 0, h: 0 };
    drawingOf((ctx) => {
      box = drawTower(ctx, spot, square('the-factory'), () => undefined, 0, 'TESSL');
    });
    expect(box.h).toBeGreaterThan(top + GLOBE_HEIGHT);
  });

  it('stands 165 high, its globe where a click on it finds it', () => {
    expect(TOWER.tower).toBe(165);
    expect(globeOn(spot)).toEqual({
      x: roof.x,
      y: roof.y - top + GLOBE_MIDDLE,
      r: GLOBE.radius + 4,
    });
    let box = {};
    drawingOf((ctx) => {
      box = drawTower(ctx, spot, square('the-factory'), () => undefined, 0, 'TESSL');
    });
    expect(box).toEqual(standing(spot, top + 112));
  });

  it('plays its globe and runs a chase down its neon sign as the globe bursts', () => {
    const play = [0, 1, 2, 3, 4].reduce<GlobePlay>(
      (was, time) => clickGlobe(was, time).play,
      stillGlobe(),
    );
    const burst = drawingOf((ctx) => {
      drawTower(
        ctx,
        spot,
        square('the-factory'),
        () => undefined,
        4 + NEON.chase,
        'TESSL',
        false,
        play,
      );
    });
    expect(burst).toContainEqual(['=shadowBlur', 32]);
    const ends = drawingOf((ctx) => {
      drawSnowGlobe(ctx, roof.x, roof.y - top, 4 + NEON.chase, false, play);
    });
    expect(burst.slice(-ends.length)).toEqual(ends);
    expect(tower(4 + NEON.chase)).not.toContainEqual(['=shadowBlur', 32]);
  });
});
