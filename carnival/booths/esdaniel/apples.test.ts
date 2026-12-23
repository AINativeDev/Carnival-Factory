import { describe, expect, it } from 'vitest';
import {
  appleUnder,
  applePoints,
  cartMiddle,
  HERO,
  onCart,
  REACH,
  SPELLS,
  spellFor,
} from './apples';
import { SPOTS } from './hops';

const place = (scale = 1) => ({ spot: SPOTS[0] ?? { gx: 0, gy: 0 }, index: 0, hop: 0, scale });

describe('the apples', () => {
  it('stand in a row along the counter, left to right and down the slope', () => {
    const points = applePoints(place(), 0);
    expect(points).toHaveLength(5);
    for (let n = 1; n < points.length; n++) {
      expect(points.at(n)?.x).toBeGreaterThan(points.at(n - 1)?.x ?? Infinity);
    }
  });

  it('bob gently, each to its own beat', () => {
    const before = applePoints(place(), 0).map((p) => p.y);
    const after = applePoints(place(), 400).map((p) => p.y);
    const moved = after.map((y, n) => y - (before.at(n) ?? 0));
    expect(Math.max(...moved.map(Math.abs))).toBeLessThanOrEqual(1.2);
    expect(moved.at(0)).not.toBeCloseTo(moved.at(1) ?? 0);
  });

  it('shrink into the middle of the cart as it puffs away', () => {
    const middle = cartMiddle(place());
    expect(onCart(place(0), { x: 10, y: 10 })).toEqual(middle);
    expect(onCart(place(0.5), { x: middle.x + 8, y: middle.y })).toEqual({
      x: middle.x + 4 * HERO,
      y: middle.y,
    });
  });

  it('picks the nearest apple within reach', () => {
    const points = [
      { x: 10, y: 10 },
      { x: 14, y: 10 },
    ];
    expect(appleUnder(points, { x: 12.5, y: 10 })).toBe(1);
    expect(appleUnder(points, { x: 11.5, y: 10 })).toBe(0);
    expect(appleUnder(points, { x: 10, y: 10 + REACH + 0.1 })).toBeUndefined();
  });

  it('hold a different spell each time an apple grows back', () => {
    expect(SPELLS).toContain(spellFor(0, 0));
    expect(spellFor(0, 0)).toBe('Everyone stop and party!');
    expect(spellFor(2, 0)).not.toBe(spellFor(2, 1));
    expect(new Set(SPELLS.map((_, n) => spellFor(0, n))).size).toBe(SPELLS.length);
  });
});
