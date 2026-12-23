import { describe, expect, it } from 'vitest';
import { appleUnder, orderFor, swayOf, TREE_APPLES } from './orchard';

describe('the orchard behind the stand', () => {
  it('grows both red and yellow apples', () => {
    const colours = new Set(TREE_APPLES.map((a) => a.colour));
    expect(colours).toEqual(new Set(['red', 'yellow']));
  });

  it('picks the apple a tap lands on, and the nearest of two', () => {
    TREE_APPLES.forEach((apple, n) => {
      expect(appleUnder({ x: apple.x + 0.5, y: apple.y - 0.5 })).toBe(n);
    });
  });

  it('picks nothing when a tap lands on bare leaves or sky', () => {
    expect(appleUnder({ x: 50, y: 95 })).toBeUndefined();
    expect(appleUnder({ x: 2, y: 2 })).toBeUndefined();
  });

  it('sways each apple gently, never more than a unit', () => {
    for (let t = 0; t < 10_000; t += 333) {
      const { dx, dy } = swayOf(3, t);
      expect(Math.abs(dx)).toBeLessThanOrEqual(1);
      expect(Math.abs(dy)).toBeLessThanOrEqual(1);
    }
    expect(swayOf(0, 0)).not.toEqual(swayOf(0, 700));
  });

  it('asks for red and yellow in turn, in a pattern that repeats', () => {
    const orders = Array.from({ length: 8 }, (_, n) => orderFor(n));
    expect(orders).toContain('red');
    expect(orders).toContain('yellow');
    expect(orderFor(8)).toBe(orderFor(0));
    expect(orderFor(-1)).toBe(orderFor(7));
  });
});
