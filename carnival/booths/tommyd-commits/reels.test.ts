import { describe, expect, it } from 'vitest';
import { dustMote, flicker, REELS, reelAfter, reelNamed, waveLevel } from './reels';

describe('the reels', () => {
  it('steps on one reel for each tap and wraps round to the first', () => {
    expect(reelAfter(0, 1)).toBe(1);
    expect(reelAfter(REELS.length - 1, 1)).toBe(0);
    expect(reelAfter(0, 2)).toBe(2);
  });

  it('stays put when nothing was tapped', () => {
    expect(reelAfter(2, 0)).toBe(2);
    expect(reelAfter(2, -3)).toBe(2);
  });

  it('names a reel for any number, even a negative one', () => {
    expect(reelNamed(0)).toBe('studio');
    expect(reelNamed(1)).toBe('waveform');
    expect(reelNamed(-1)).toBe('title');
    expect(reelNamed(4)).toBe('waveform');
  });

  it('keeps the waves, the dust and the flicker in range', () => {
    for (let time = 0; time < 20000; time += 700) {
      for (let n = 0; n < 12; n++) {
        const level = waveLevel(time, n);
        expect(level).toBeGreaterThanOrEqual(0);
        expect(level).toBeLessThanOrEqual(1);
        const mote = dustMote(time, n);
        expect(mote.along).toBeGreaterThanOrEqual(0);
        expect(mote.along).toBeLessThan(1);
        expect(mote.across).toBeGreaterThan(0);
        expect(mote.across).toBeLessThan(1);
      }
      expect(flicker(time)).toBeGreaterThanOrEqual(0.92);
      expect(flicker(time)).toBeLessThanOrEqual(1);
    }
  });
});
