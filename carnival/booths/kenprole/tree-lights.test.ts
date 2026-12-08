import { describe, expect, it } from 'vitest';
import { bulbs, twinkle } from './tree-lights';

describe('the tree lights', () => {
  it('hang a few hundred bulbs inside the tree, in rainbow and warm white', () => {
    const lights = bulbs();
    expect(lights.length).toBeGreaterThan(150);
    expect(new Set(lights.map((bulb) => bulb.colour)).size).toBeGreaterThanOrEqual(6);
    for (const bulb of lights) {
      expect(bulb.y).toBeGreaterThan(10);
      expect(bulb.y).toBeLessThan(54);
      expect(Math.abs(bulb.x - 50)).toBeLessThan(18);
    }
  });

  it('twinkle gently between dim and bright, slowly', () => {
    for (let time = 0; time < 4000; time += 37) {
      const level = twinkle(3, time);
      expect(level).toBeGreaterThanOrEqual(0.35);
      expect(level).toBeLessThanOrEqual(1);
      expect(Math.abs(twinkle(3, time + 16) - level)).toBeLessThan(0.05);
    }
  });
});
