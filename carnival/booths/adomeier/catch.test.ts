import { describe, expect, it } from 'vitest';
import { biggerOf, chance, FISH, fishFor } from './catch';

describe('what bites under the ice', () => {
  it('rolls the same number from 0 to 1 for the same seed, and different ones for others', () => {
    const rolls = [1, 2, 3, 4, 5, 1234, 98_765].map(chance);
    for (const roll of rolls) {
      expect(roll).toBeGreaterThanOrEqual(0);
      expect(roll).toBeLessThan(1);
    }
    expect(chance(42)).toBe(chance(42));
    expect(new Set(rolls).size).toBe(rolls.length);
  });

  it('spreads its rolls over the whole range', () => {
    const rolls = Array.from({ length: 2000 }, (_, n) => chance(n * 7 + 3));
    const low = rolls.filter((roll) => roll < 0.05).length;
    const high = rolls.filter((roll) => roll > 0.95).length;
    expect(low).toBeGreaterThan(40);
    expect(high).toBeGreaterThan(40);
  });

  it('catches mostly perch and crappie, and a trophy muskie only rarely', () => {
    expect(fishFor(0, 0).species).toBe('perch');
    expect(fishFor(0.36, 0).species).toBe('crappie');
    expect(fishFor(0.61, 0).species).toBe('walleye');
    expect(fishFor(0.81, 0).species).toBe('northern pike');
    expect(fishFor(0.96, 0).species).toBe('muskie');
    expect(fishFor(0.9999, 0).species).toBe('muskie');
    expect(fishFor(1, 0).species).toBe('muskie');
    const weights = FISH.map((fish) => fish.weight);
    expect(weights.reduce((sum, weight) => sum + weight, 0)).toBeCloseTo(1);
    expect(Math.min(...weights)).toBe(FISH.find((fish) => fish.species === 'muskie')?.weight);
  });

  it('sizes each catch in whole inches within its species’ range', () => {
    expect(fishFor(0, 0)).toEqual({ species: 'perch', name: 'Perch', inches: 6, trophy: false });
    expect(fishFor(0, 0.9999).inches).toBe(12);
    expect(fishFor(0.7, 0.5).inches).toBe(21);
    expect(fishFor(0.99, 0.5)).toEqual({
      species: 'muskie',
      name: 'Trophy muskie',
      inches: 47,
      trophy: true,
    });
  });

  it('keeps the longer of two fish as the best', () => {
    const perch = fishFor(0, 0.5);
    const pike = fishFor(0.85, 0.5);
    expect(biggerOf(undefined, perch)).toBe(perch);
    expect(biggerOf(pike, perch)).toBe(pike);
    expect(biggerOf(perch, pike)).toBe(pike);
    expect(biggerOf(perch, { ...perch })).toBe(perch);
  });
});
