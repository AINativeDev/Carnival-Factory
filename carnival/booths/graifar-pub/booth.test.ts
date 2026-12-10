import { describe, expect, it } from 'vitest';
import {
  CEILING,
  FLOOR,
  ICICLE_LENGTH,
  icicleAt,
  REST_EVERY,
  restElf,
  restIcicle,
  ROCKS,
  rockOver,
  scatter,
  timeAtDepth,
  tipAt,
} from './icicles';

describe('the icicles of a round', () => {
  it('trembles first, then drops, the first one a moment after the round starts', () => {
    const first = icicleAt(0, 5_000);
    expect(first.start).toBe(6_200);
    expect(first.drop).toBeGreaterThan(first.start);
    expect(tipAt(first, first.start)).toBe(CEILING + ICICLE_LENGTH);
    expect(tipAt(first, first.drop + first.fall)).toBe(FLOOR);
  });

  it('comes ever closer together and falls ever faster, without ever overtaking', () => {
    for (let k = 0; k < 60; k++) {
      const now = icicleAt(k, 0);
      const after = icicleAt(k + 1, 0);
      expect(after.start).toBeGreaterThan(now.start);
      expect(after.fall).toBeLessThanOrEqual(now.fall);
      expect(after.drop + after.fall).toBeGreaterThan(now.drop + now.fall);
    }
    expect(icicleAt(50, 0).fall).toBe(1_000);
  });

  it('falls the same in every round, inside the cave', () => {
    expect(icicleAt(7, 0).x).toBe(icicleAt(7, 9_000).x);
    for (let k = 0; k < 50; k++) {
      expect(scatter(k)).toBeGreaterThanOrEqual(0);
      expect(scatter(k)).toBeLessThan(1);
    }
  });

  it('speeds up as it falls, and knows when it reaches a depth', () => {
    const icicle = icicleAt(0, 0);
    const half = icicle.drop + icicle.fall / 2;
    const quarterWay = CEILING + ICICLE_LENGTH + (FLOOR - CEILING - ICICLE_LENGTH) / 4;
    expect(tipAt(icicle, half)).toBeCloseTo(quarterWay);
    expect(timeAtDepth(icicle, quarterWay)).toBeCloseTo(half);
    expect(timeAtDepth(icicle, 200)).toBe(icicle.drop + icicle.fall);
    expect(timeAtDepth(icicle, 0)).toBe(icicle.drop);
  });
});

describe('the ice rocks', () => {
  it('stand over their own stretch of floor', () => {
    ROCKS.forEach((rock, n) => {
      expect(rockOver(rock.x)).toBe(n);
    });
    expect(rockOver(36)).toBeUndefined();
    expect(rockOver(2)).toBeUndefined();
  });
});

describe('the cave at rest', () => {
  it('lets an icicle loose now and then, which the elf meets halfway down', () => {
    const show = restIcicle(3);
    expect(show.start).toBe(3 * REST_EVERY);
    expect(show.meet).toBeGreaterThan(show.drop);
    expect(show.meet).toBeLessThan(show.drop + show.fall);
    expect(show.x).toBeGreaterThanOrEqual(14);
    expect(show.x).toBeLessThanOrEqual(86);
  });

  it('has the elf strolling about the middle of the cave', () => {
    expect(restElf(0)).toBe(50);
    for (let t = 0; t < 20_000; t += 700) expect(Math.abs(restElf(t) - 50)).toBeLessThanOrEqual(18);
  });
});
