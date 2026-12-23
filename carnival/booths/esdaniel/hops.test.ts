import { describe, expect, it } from 'vitest';
import { cartAt, hopsFrom, PUFF, SPOTS, spotAfter } from './hops';

describe('the cart hopping', () => {
  it('never pops up on the spot it just left, and visits every spot', () => {
    const seen = new Set<number>();
    for (let hop = 0; hop < 40; hop++) {
      expect(spotAfter(2, hop + 1)).not.toBe(spotAfter(2, hop));
      seen.add(spotAfter(2, hop));
    }
    expect(seen.size).toBe(SPOTS.length);
    expect(spotAfter(3, 0)).toBe(3);
  });

  it('stands full size mid-stay, shrinks before a hop and grows after it', () => {
    const hops = { epoch: 1_000, period: 4_000, first: 1 };
    expect(cartAt(hops, 3_000)).toMatchObject({ index: 1, hop: 0, scale: 1 });
    expect(cartAt(hops, 5_000 - PUFF / 2).scale).toBeCloseTo(0.5);
    const after = cartAt(hops, 5_000 + PUFF / 4);
    expect(after.hop).toBe(1);
    expect(after.index).toBe(spotAfter(1, 1));
    expect(after.scale).toBeCloseTo(0.25);
    expect(after.spot).toBe(SPOTS[after.index]);
  });

  it('starts full size at its first spot, even before the hops began', () => {
    const hops = { epoch: 1_000, period: 4_000, first: 4 };
    expect(cartAt(hops, 0)).toMatchObject({ index: 4, scale: 1 });
    expect(cartAt(hops, 1_000).scale).toBe(1);
  });

  it('carries on from wherever the cart stands when the pace changes', () => {
    const hops = { epoch: 0, period: 5_000, first: 0 };
    const quick = hopsFrom(hops, 12_000, 2_500);
    expect(quick).toEqual({ epoch: 12_000, period: 2_500, first: spotAfter(0, 2) });
    expect(cartAt(quick, 12_000).spot).toBe(cartAt(hops, 12_000).spot);
  });
});
