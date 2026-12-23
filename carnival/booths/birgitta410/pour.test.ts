import { describe, expect, it } from 'vitest';
import {
  BURN,
  DRIP_FALL,
  dripLandings,
  dripsFalling,
  dripsLanded,
  flame,
  GOAL,
  judge,
  LITRES,
  POUR,
  type Pour,
  pourLength,
  PROST,
  prost,
  ripples,
  ROUND,
  shrug,
  splash,
  sugarloaf,
} from './pour';

const good: Pour = { at: 1_000, quality: 'good', offset: 0 };
const small: Pour = { at: 1_000, quality: 'small', offset: 0.3 };
const miss: Pour = { at: 1_000, quality: 'miss', offset: 0.9 };
const burning = good.at + POUR;

describe('judging a pour', () => {
  it('soaks the sugar when the ladle is right over it, a little off gives a small flame, wide misses', () => {
    expect(judge(0)).toBe('good');
    expect(judge(-0.18)).toBe('good');
    expect(judge(0.3)).toBe('small');
    expect(judge(-0.45)).toBe('small');
    expect(judge(0.5)).toBe('miss');
    expect(judge(-1)).toBe('miss');
  });

  it('makes a perfect round of five good pours exactly the 9,000 litre goal', () => {
    expect(dripLandings(good).length * LITRES * ROUND).toBe(GOAL);
    expect(dripLandings(small).length).toBeLessThan(dripLandings(good).length);
    expect(dripLandings(miss)).toEqual([]);
  });

  it('takes longest for a big flame, and a miss is over after the shrug', () => {
    expect(pourLength('good')).toBe(POUR + BURN + PROST);
    expect(pourLength('small')).toBeLessThan(pourLength('good'));
    expect(pourLength('miss')).toBeLessThan(pourLength('small'));
  });
});

describe('the flame and the caramel', () => {
  it('catches after the pour, burns steadily, and dies down as the sugar melts', () => {
    expect(flame(good, good.at + 100)).toBe(0);
    expect(flame(good, burning + BURN / 2)).toBe(1);
    expect(flame(small, burning + 3_500 / 2)).toBeCloseTo(0.55);
    expect(flame(good, burning + BURN + 1)).toBe(0);
    expect(flame(miss, burning + 500)).toBe(0);
    // It grows and fades slowly, never flashing on.
    expect(flame(good, burning + 100)).toBeLessThan(0.3);
    expect(flame(good, burning + BURN - 100)).toBeLessThan(0.3);
  });

  it('drips caramel through the burn, each landing after its fall with a ripple', () => {
    const landings = dripLandings(good);
    const first = landings[0] ?? 0;
    expect(first).toBeGreaterThan(burning + DRIP_FALL);
    expect(dripsLanded(good, first - 1)).toBe(0);
    expect(dripsLanded(good, first)).toBe(1);
    expect(dripsLanded(good, burning + BURN + DRIP_FALL)).toBe(landings.length);
    expect(dripsFalling(good, first - DRIP_FALL / 2)).toEqual([{ k: 0, fall: 0.5 }]);
    expect(ripples(good, first + 1)).toHaveLength(1);
    expect(ripples(good, first - 1)).toHaveLength(0);
  });

  it('melts the sugarloaf, then sets a fresh one, and the queue says Prost', () => {
    expect(sugarloaf(good, good.at).left).toBe(1);
    expect(sugarloaf(good, burning + BURN).left).toBeCloseTo(0.3);
    const fresh = sugarloaf(good, burning + BURN + 1);
    expect(fresh.left).toBe(1);
    expect(fresh.drop).toBeGreaterThan(0.9);
    expect(sugarloaf(good, burning + BURN + PROST).drop).toBe(0);
    expect(prost(good, burning + BURN - 1)).toBeUndefined();
    expect(prost(good, burning + BURN + PROST / 2)).toBeCloseTo(0.5);
    expect(prost(good, burning + BURN + PROST)).toBeUndefined();
    expect(prost(miss, burning)).toBeUndefined();
  });

  it('splashes a miss onto the gallery and the elf shrugs, leaving the sugar as it was', () => {
    expect(splash(miss, miss.at)).toBeUndefined();
    expect(splash(miss, miss.at + POUR)).toBeGreaterThan(0);
    expect(splash(good, good.at + POUR)).toBeUndefined();
    expect(shrug(miss, miss.at + POUR)).toBeGreaterThan(0);
    expect(shrug(miss, miss.at + 10_000)).toBeUndefined();
    expect(shrug(good, good.at + POUR)).toBeUndefined();
    expect(sugarloaf(miss, miss.at + POUR)).toEqual({ left: 1, drop: 0 });
  });
});
