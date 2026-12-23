import { describe, expect, it } from 'vitest';
import { BREW, brewAt, steamOf } from './brew';

describe('the brewing loop at each cauldron', () => {
  it('pours, stirs, steams and serves in turn, round and round', () => {
    expect(brewAt(0, 0)).toEqual({ stage: 'pour', t: 0 });
    expect(brewAt(BREW * 0.25, 0).stage).toBe('stir');
    expect(brewAt(BREW * 0.5, 0).stage).toBe('steam');
    expect(brewAt(BREW * 0.75, 0).stage).toBe('serve');
    expect(brewAt(BREW, 0)).toEqual({ stage: 'pour', t: 0 });
    expect(brewAt(BREW * 0.125, 0).t).toBeCloseTo(0.5);
  });

  it('keeps each cat a third of a loop behind the last, so one is always serving', () => {
    expect(brewAt(0, 1)).toEqual(brewAt(BREW / 3, 0));
    expect(brewAt(0, 2)).toEqual(brewAt((BREW * 2) / 3, 0));
  });

  it('copes with time before the page started', () => {
    expect(brewAt(-BREW * 0.25, 0).stage).toBe('serve');
  });
});

describe('the steam over a cauldron', () => {
  it('rises while the cat stirs, billows at its height and fades as the mugs go out', () => {
    expect(steamOf({ stage: 'pour', t: 0.5 })).toBeCloseTo(0.25);
    expect(steamOf({ stage: 'stir', t: 0 })).toBeCloseTo(0.25);
    expect(steamOf({ stage: 'stir', t: 1 })).toBeCloseTo(1);
    expect(steamOf({ stage: 'steam', t: 0.5 })).toBe(1);
    expect(steamOf({ stage: 'serve', t: 1 })).toBeCloseTo(0.25);
  });
});
