import { describe, expect, it } from 'vitest';
import { elfHop } from './elves';

describe('the elves', () => {
  it('only sway a little at rest', () => {
    for (let t = 0; t < 5_000; t += 37) {
      expect(elfHop(1, t, 0)).toBeGreaterThanOrEqual(0);
      expect(elfHop(1, t, 0)).toBeLessThanOrEqual(0.6);
    }
  });

  it('jump high when a spell starts a party, each to its own beat', () => {
    const highest = (n: number, party: number) =>
      Math.max(...Array.from({ length: 200 }, (_, t) => elfHop(n, t * 7, party)));
    expect(highest(0, 1)).toBeGreaterThan(4);
    expect(highest(0, 0.5)).toBeLessThan(highest(0, 1));
    expect(elfHop(0, 300, 1)).not.toBeCloseTo(elfHop(2, 300, 1));
  });
});
