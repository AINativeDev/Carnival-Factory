import { describe, expect, it } from 'vitest';
import { moteAt, sparkOut } from './magic';

describe('the magic in the air', () => {
  it('keeps the drifting sparkles on the square, rising slowly', () => {
    for (let n = 0; n < 18; n++) {
      const m = moteAt(n, 12_345);
      expect(m.x).toBeGreaterThanOrEqual(0);
      expect(m.x).toBeLessThan(100);
      expect(m.y).toBeGreaterThan(0);
      expect(m.y).toBeLessThanOrEqual(96);
      expect(moteAt(n, 12_445).y).toBeLessThan(m.y + 0.01);
    }
  });

  it('flings a burst out from where the spell came from, then lets it float up', () => {
    const at = { x: 50, y: 50 };
    expect(sparkOut(at, 0, 8, 0, 10)).toEqual(at);
    const out = sparkOut(at, 0, 8, 700, 10);
    expect(Math.hypot(out.x - 50, out.y - 50)).toBeGreaterThan(5);
    expect(sparkOut(at, 0, 8, 1_400, 10).y).toBeLessThan(out.y);
  });
});
