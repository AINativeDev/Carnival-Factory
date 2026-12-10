import { describe, expect, it } from 'vitest';
import {
  APPROACH,
  AUTO,
  autoLadle,
  autoPour,
  ladleAt,
  LEAD,
  swingOffset,
  swingPeriod,
} from './ladle';
import { flame, POUR, type Pour } from './pour';

describe('the elf pouring on its own', () => {
  it('pours a good pour every twelve seconds, already burning on the first frame', () => {
    expect(autoPour(0).at).toBe(-LEAD);
    expect(flame(autoPour(0), 0)).toBeGreaterThan(0.5);
    expect(autoPour(AUTO - LEAD).at).toBe(AUTO - LEAD);
    expect(autoPour(AUTO - LEAD - 1).at).toBe(-LEAD);
    expect(autoPour(5_000).quality).toBe('good');
  });

  it('dips the ladle in the barrel, then carries it over the sugarloaf in time to pour', () => {
    const pour = autoPour(0);
    const next = pour.at + AUTO;
    expect(autoLadle(next - APPROACH - 800).dip).toBeGreaterThan(0.9);
    expect(autoLadle(next - APPROACH - 800).over).toBe(0);
    expect(autoLadle(next - 1).over).toBeGreaterThan(0.9);
    expect(autoLadle(next - 1).offset).toBe(0);
    expect(autoLadle(next + POUR / 2).tilt).toBeCloseTo(1);
  });
});

describe('the ladle in a game', () => {
  it('swings a little faster for each sugarloaf', () => {
    expect(swingPeriod(1)).toBeLessThan(swingPeriod(0));
    expect(swingPeriod(4)).toBeLessThan(swingPeriod(3));
    expect(swingOffset(0, 0, 0)).toBe(1);
    expect(swingOffset(0, 0, swingPeriod(0) / 2)).toBeCloseTo(-1);
    expect(swingOffset(0, 0, swingPeriod(0) / 4)).toBeCloseTo(0);
  });

  it('swings in from the barrel once ready, and tips where it was poured', () => {
    const ready = ladleAt(undefined, 1_000, 0.6, 1_000 + APPROACH / 2);
    expect(ready).toEqual({ over: 0.5, offset: 0.6, tilt: 0, dip: 0 });
    const pour: Pour = { at: 2_000, quality: 'small', offset: 0.3 };
    const tipping = ladleAt(pour, 9_000, 0, 2_000 + POUR / 2);
    expect(tipping.offset).toBe(0.3);
    expect(tipping.over).toBe(1);
    expect(ladleAt(pour, 9_000, 0, 2_000 + POUR + 300).over).toBeCloseTo(0.5);
    expect(ladleAt(pour, 9_000, 0, 5_000).over).toBe(0);
  });

  it('rests by the barrel before a call to pour when nothing has been poured', () => {
    expect(ladleAt(undefined, 5_000, 1, 1_000)).toEqual({ over: 0, offset: 0, tilt: 0, dip: 0 });
  });
});
