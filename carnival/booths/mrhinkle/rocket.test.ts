import { describe, expect, it } from 'vitest';
import { FLIGHT, rocketAt } from './flight';
import { exhaustGlow, flameTip } from './rocket';

describe('the rocket in flight', () => {
  it('keeps its flame and its exhaust glow inside the square all the way round', () => {
    for (let since = 0; since < FLIGHT; since += 5) {
      const pose = rocketAt(since);
      const halo = exhaustGlow(pose);
      expect(halo.y - halo.r).toBeGreaterThanOrEqual(0);
      for (let time = 0; time < 2_000; time += 37) {
        const tip = flameTip(pose, time);
        expect(tip.y).toBeGreaterThanOrEqual(0);
        expect(tip.x).toBeLessThanOrEqual(100);
      }
    }
  });
});
