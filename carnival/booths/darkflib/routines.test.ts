import { describe, expect, it } from 'vitest';
import { ROAST, POKE, poke, pour, roast, toasted } from './routines';

describe('what the guests get up to on their own', () => {
  it('the fox holds out a marshmallow, toasts it golden, then eats it', () => {
    expect(roast(0).reach).toBe(0);
    expect(roast(ROAST * 0.4).reach).toBe(1);
    expect(roast(ROAST * 0.4).held).toBe(true);
    expect(roast(ROAST * 0.95).held).toBe(false);
    expect(roast(ROAST * 0.2).toast).toBeLessThan(roast(ROAST * 0.6).toast);
    expect(roast(ROAST + 10).reach).toBe(roast(10).reach);
  });

  it('names how toasted a marshmallow is', () => {
    expect(toasted(0)).toBe(0);
    expect(toasted(0.6)).toBe(1);
    expect(toasted(1)).toBe(2);
  });

  it('pokes the fire twice in each round of its routine, then rests', () => {
    const jabs = Array.from({ length: 100 }, (_, n) => poke((POKE * n) / 100));
    expect(Math.max(...jabs)).toBeCloseTo(1, 1);
    expect(poke(POKE * 0.9)).toBe(0);
  });

  it('the barkeep slides a mug along the bar now and then', () => {
    expect(pour(0)).toBe(0);
    expect(pour(2_500)).toBeGreaterThan(0);
    expect(pour(2_500)).toBeLessThanOrEqual(1);
  });
});
