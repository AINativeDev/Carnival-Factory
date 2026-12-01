import { describe, expect, it } from 'vitest';
import {
  DRIFT_TOP,
  FLAKES,
  flakeLift,
  globeTilt,
  seeded,
  shakeAt,
  SHAKE,
  snowFlakes,
} from './snow-globe-shake';

/** The most the globe leans across a stretch of time, sampled every 5 ms. */
const most = (from: number, to: number, close: boolean) => {
  let lean = 0;
  for (let t = from; t < to; t += 5) lean = Math.max(lean, Math.abs(globeTilt(t, close)));
  return lean;
};

describe("the snow globe's shake", () => {
  it('comes every 9 seconds, and every 3 with someone close', () => {
    expect(shakeAt(0, false)).toEqual({ age: 0, every: 9_000, clicked: false });
    expect(shakeAt(9_400, false)).toEqual({ age: 400, every: 9_000, clicked: false });
    expect(shakeAt(3_400, true)).toEqual({ age: 400, every: 3_000, clicked: false });
    expect(shakeAt(3_400, false).age).toBe(3_400);
  });

  it('tips the globe back and forth for about a second, dying away, then leaves it still', () => {
    expect(globeTilt(0, false)).toBe(0);
    const swings = [55, 238, 422].map((t) => globeTilt(t, false));
    expect(swings.map(Math.sign)).toEqual([1, -1, 1]);
    // Each swing is smaller than the one before.
    const sizes = swings.map(Math.abs);
    expect(sizes[0]).toBeGreaterThan(sizes[1] ?? 1);
    expect(sizes[1]).toBeGreaterThan(sizes[2] ?? 1);
    expect(most(0, SHAKE.wobble, false)).toBeCloseTo(0.075, 2);
    expect(globeTilt(SHAKE.wobble, false)).toBe(0);
    expect(globeTilt(SHAKE.wobble - 1, false)).toBeCloseTo(0, 5);
    expect(most(SHAKE.wobble, SHAKE.every, false)).toBe(0);
  });

  it('shakes twice as hard, and three times as often, with someone close', () => {
    expect(globeTilt(55, true)).toBeCloseTo(2 * globeTilt(55, false));
    expect(globeTilt(3_055, true)).toBeCloseTo(globeTilt(55, true));
    expect(globeTilt(3_055, false)).toBe(0);
  });
});

describe("the snow globe's snow", () => {
  it('flies up fast, then drifts slowly down until it settles', () => {
    expect(flakeLift(0, 5_000)).toBe(0);
    expect(flakeLift(SHAKE.toss / 2, 5_000)).toBeCloseTo(Math.SQRT1_2);
    expect(flakeLift(SHAKE.toss, 5_000)).toBe(1);
    expect(flakeLift(SHAKE.toss + 2_500, 5_000)).toBeCloseTo(0.5);
    expect(flakeLift(SHAKE.toss + 5_000, 5_000)).toBe(0);
    expect(flakeLift(SHAKE.toss + 6_000, 5_000)).toBe(0);
  });

  it('gives every flake its own place, always the same', () => {
    expect(seeded(3, 1)).toBe(seeded(3, 1));
    expect(seeded(3, 1)).not.toBe(seeded(4, 1));
    expect(seeded(3, 1)).not.toBe(seeded(3, 2));
    expect(seeded(3, 1)).toBeCloseTo(0.4547, 3);
    for (let n = 0; n < 50; n++) {
      expect(seeded(n, 7)).toBeGreaterThanOrEqual(0);
      expect(seeded(n, 7)).toBeLessThan(1);
    }
  });

  it('lies settled on the drift between shakes, and in the same places each time', () => {
    const settled = snowFlakes(8_900, false);
    expect(settled).toHaveLength(FLAKES);
    for (const flake of settled) {
      expect(flake.y).toBeGreaterThanOrEqual(DRIFT_TOP);
      expect(flake.y).toBeLessThan(DRIFT_TOP + 0.06);
      expect(Math.abs(flake.x)).toBeLessThan(0.6);
    }
    expect(snowFlakes(0, false)).toEqual(settled);
    expect(snowFlakes(17_900, false)).toEqual(settled);
    expect(snowFlakes(2_900, true)).toEqual(settled);
  });

  it('is tossed high and swirls at first, then falls back towards the drift', () => {
    const tossed = snowFlakes(SHAKE.toss, false);
    const later = snowFlakes(3_000, false);
    const settled = snowFlakes(0, false);
    tossed.forEach((flake, n) => {
      const rest = settled[n] ?? flake;
      const now = later[n] ?? flake;
      expect(flake.y).toBeLessThan(rest.y - 0.59);
      expect(flake.y).toBeLessThan(now.y);
      expect(now.y).toBeLessThan(rest.y);
    });
    // Swirling: the flakes are off their places across, more at first than later.
    const across = (flakes: typeof tossed) =>
      flakes.reduce((sum, flake, n) => sum + Math.abs(flake.x - (settled[n]?.x ?? 0)), 0);
    expect(across(tossed)).toBeGreaterThan(across(later));
    expect(across(later)).toBeGreaterThan(0);
  });

  it('lands every flake before the next shake, sooner with someone close', () => {
    expect(snowFlakes(SHAKE.toss + 0.95 * (SHAKE.every - SHAKE.toss), false)).toEqual(
      snowFlakes(0, false),
    );
    expect(snowFlakes(2_000, true)).not.toEqual(snowFlakes(0, true));
    expect(snowFlakes(SHAKE.toss + 0.95 * (SHAKE.closeEvery - SHAKE.toss), true)).toEqual(
      snowFlakes(0, true),
    );
  });
});
