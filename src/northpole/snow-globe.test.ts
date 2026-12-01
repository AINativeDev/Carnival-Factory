import { describe, expect, it } from 'vitest';
import { drawingOf, fingerprint } from '../test-support/recording-canvas';
import { clickGlobe, PLAY, stillGlobe, type GlobePlay } from './globe-play';
import { drawSnowGlobe, GLOBE, GLOBE_HEIGHT, GLOBE_MIDDLE } from './snow-globe';
import { FLAKES, globeTilt } from './snow-globe-shake';
import { drawTesslMark } from './tessl-mark';
import { theme } from './theme';

const { colors } = theme;
const globe = (time: number, close = false, play?: GlobePlay) =>
  drawingOf((ctx) => {
    drawSnowGlobe(ctx, 40, 300, time, close, play);
  });

/** The globe after clicks at each of `times`, from still. */
const clicked = (...times: number[]) =>
  times.reduce<GlobePlay>((play, time) => clickGlobe(play, time).play, stillGlobe());

describe('the snow globe', () => {
  it('stands on its roof, as tall as its base and glass', () => {
    expect(GLOBE_HEIGHT).toBe(GLOBE.base + 2 * GLOBE.radius - 4);
    const calls = globe(0);
    expect(calls.slice(0, 2)).toEqual([['save'], ['translate', 40, 300]]);
    expect(calls.at(-1)).toEqual(['restore']);
  });

  it('holds the Tessl mark standing still in its middle, two thirds of its width', () => {
    const mark = drawingOf((ctx) => {
      drawTesslMark(ctx, 0, -51.252786, 48);
    });
    for (const time of [0, 300, 4_000]) {
      const calls = globe(time);
      const at = calls.findIndex(([name, x]) => name === 'translate' && x === 0);
      expect(calls[at]?.[2]).toBeCloseTo(-51.252786, 3);
      expect(calls.slice(at - 1, at - 1 + mark.length).map(([name]) => name)).toEqual(
        mark.map(([name]) => name),
      );
    }
  });

  it('is glass round dusk, with a drift, snow, a shine and a rim, on a wooden base with a gold band', () => {
    const calls = globe(0);
    const fills = calls.filter(([name]) => name === '=fillStyle').map(([, color]) => color);
    expect(fills.slice(0, 5)).toEqual([
      colors.tessl,
      colors.cocoa,
      colors.gold,
      colors.dusk,
      colors.snow,
    ]);
    expect(calls).toContainEqual(['arc', 0, -46, GLOBE.radius, 0, 6.283185]);
    expect(calls).toContainEqual(['stroke']);
    expect(calls.filter(([name]) => name === 'clip')).toHaveLength(4);
    const flakes = calls.filter(([name, , , r]) => name === 'arc' && r === 1.4);
    expect(flakes).toHaveLength(FLAKES);
  });

  it('tips on its base as it is shaken, harder with someone close', () => {
    const tilt = (calls: ReturnType<typeof globe>) =>
      calls.find(([name]) => name === 'rotate')?.[1];
    expect(tilt(globe(0))).toBe(0);
    expect(tilt(globe(55))).toBeCloseTo(globeTilt(55, false), 5);
    expect(tilt(globe(3_055, true))).toBeCloseTo(globeTilt(3_055, true), 5);
    expect(globe(8_800)).toEqual(globe(0));
    expect(globe(500)).not.toEqual(globe(500, true));
  });

  it('draws as pinned', () => {
    expect([0, 200, 2_500, 8_000].map((t) => fingerprint(globe(t)))).toMatchInlineSnapshot(`
      [
        "f14256d99f82bd82 (337 calls)",
        "1eafdb2349243635 (337 calls)",
        "07c2e1b4afa6cbac (337 calls)",
        "13ca37394bb4aae9 (337 calls)",
      ]
    `);
    expect(fingerprint(globe(1_000, true))).toMatchInlineSnapshot(`"f1c8228c0b156a3d (337 calls)"`);
  });
});

describe('the snow globe, played with', () => {
  const rim = (calls: ReturnType<typeof globe>) =>
    calls.filter(([name]) => name === '=strokeStyle').map(([, color]) => color);

  it('sits its glass a little down in its base', () => {
    expect(GLOBE_MIDDLE).toBe(-46);
  });

  it('glows green inside as it winds up, its rim turning green once it is wound', () => {
    const once = globe(100, false, clicked(0));
    expect(once).toContainEqual(['=fillStyle', colors.aurora]);
    expect(once).toContainEqual(['=globalAlpha', 0.08]);
    expect(rim(once)).toEqual([colors.aurora]);
    expect(rim(globe(100))).toEqual([colors.snow]);
    // Once the tension has died away it's the still globe's again, but for its tilt.
    expect(rim(globe(1_900, false, clicked(0)))).toEqual([colors.snow]);
    expect(rim(globe(1_500, false, clicked(0)))).toEqual([colors.aurora]);
    expect(rim(globe(1_850, false, clicked(0)))).toEqual([colors.snow]);
    expect(globe(1_500, false, clicked(0))).toContainEqual(['=globalAlpha', 0.55]);
  });

  it('loosens the mark, piece by piece, as it winds up', () => {
    const rotates = (calls: ReturnType<typeof globe>) =>
      calls.filter(([name]) => name === 'rotate');
    expect(rotates(globe(100))).toHaveLength(1);
    expect(rotates(globe(100, false, clicked(0)))).toHaveLength(7);
  });

  it('bursts with a flash, sparkles as the pieces lock and a puff of snow out of its top', () => {
    const play = clicked(0, 1, 2, 3, 4);
    const flash = globe(104, false, play);
    expect(flash).toContainEqual(['=globalAlpha', 0.4]);
    const puff = flash.filter(([name, , y]) => name === 'arc' && typeof y === 'number' && y < -82);
    expect(puff.length).toBeGreaterThan(0);
    const lock = globe(4 + PLAY.burst * 0.9, false, play);
    expect(lock).toContainEqual(['=fillStyle', colors.aurora]);
    expect(lock.filter(([name]) => name === 'arc').length).toBeGreaterThan(
      globe(100).filter(([name]) => name === 'arc').length + 44,
    );
    // Over, it's back as it was.
    expect(globe(9_000 + 4 + PLAY.burst, false, play)).toEqual(globe(9_000 + 4 + PLAY.burst));
  });
});
