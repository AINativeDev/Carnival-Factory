import { describe, expect, it } from 'vitest';
import type { Ctx } from './brushes';
import { HOP, ROBIN_CYCLE, robinAt } from './robin';
import { scarfTail } from './scarf';
import { drawScarfSnow, scarfSnow, type ScarfFlake } from './scarf-snow';

/** Seconds into the visit when the robin is about to take off on hop `hop` of its first pass. */
const justBefore = (hop: number) => hop * HOP - 0.01;

const settled = (flakes: ScarfFlake[]) => flakes.filter((flake) => !flake.falling);
const falling = (flakes: ScarfFlake[]) => flakes.filter((flake) => flake.falling);

describe('scarfSnow', () => {
  it('has no flakes while the robin is out of sight', () => {
    expect(scarfSnow(100, ROBIN_CYCLE - 0.5)).toEqual([]);
  });

  it('starts each crossing with a clean scarf', () => {
    expect(scarfSnow(100, 0.01)).toEqual([]);
  });

  it('gathers a few flakes on the scarf while the robin stands between hops', () => {
    const flakes = settled(scarfSnow(100, justBefore(4)));
    expect(flakes.length).toBeGreaterThanOrEqual(2);
    expect(flakes.length).toBeLessThanOrEqual(4);
  });

  it('sits the settled flakes on the scarf’s tail', () => {
    const seconds = justBefore(4);
    const robin = robinAt(100, seconds);
    expect(robin).toBeDefined();
    if (!robin) return;
    const tail = scarfTail(robin, 100);
    for (const flake of settled(scarfSnow(100, seconds))) {
      const nearest = Math.min(...tail.map(([x, y]) => Math.hypot(x - flake.x, y - flake.y)));
      expect(nearest).toBeLessThan(1.2);
      expect(flake.alpha).toBe(1);
    }
  });

  it('shakes every flake off when the robin hops', () => {
    const before = settled(scarfSnow(100, justBefore(4)));
    const after = scarfSnow(100, 4 * HOP + 0.05);
    expect(falling(after).length).toBe(before.length);
  });

  it('lets the shaken flakes tumble down and fade, never below the robin’s feet', () => {
    const early = falling(scarfSnow(100, 4 * HOP + 0.05));
    const late = falling(scarfSnow(100, 4 * HOP + 0.3));
    const robin = robinAt(100, 4 * HOP + 0.3);
    expect(late.length).toBe(early.length);
    late.forEach((flake, i) => {
      expect(flake.y).toBeGreaterThan(early[i]?.y ?? Infinity);
      expect(flake.alpha).toBeLessThan(early[i]?.alpha ?? 0);
      expect(flake.y).toBeLessThanOrEqual(robin?.y ?? 0);
    });
  });

  it('has gone by the next hop, so only the newest flakes are ever on the robin', () => {
    expect(falling(scarfSnow(100, justBefore(5))).every((flake) => flake.alpha === 0)).toBe(true);
  });

  it('settles differently from hop to hop', () => {
    expect(settled(scarfSnow(100, justBefore(4)))).not.toEqual(
      settled(scarfSnow(100, justBefore(6))),
    );
  });

  it('drifts each flake down onto the scarf rather than popping it there', () => {
    const all = Array.from({ length: 50 }, (_, i) => scarfSnow(100, 3 * HOP + i * 0.01)).flat();
    expect(all.some((flake) => !flake.falling && flake.alpha < 1)).toBe(true);
  });

  it('plays the same from the time alone, each cycle, scaled with the square', () => {
    const seconds = 4 * HOP + 0.1;
    const small = scarfSnow(100, seconds);
    const again = scarfSnow(100, seconds + ROBIN_CYCLE * 2);
    expect(again.length).toBe(small.length);
    small.forEach((flake, i) => {
      expect(again[i]?.x).toBeCloseTo(flake.x);
      expect(again[i]?.alpha).toBeCloseTo(flake.alpha);
    });
    const large = scarfSnow(400, seconds);
    expect(small.length).toBeGreaterThan(0);
    small.forEach((flake, i) => {
      expect(large[i]?.x).toBeCloseTo(flake.x * 4);
      expect(large[i]?.y).toBeCloseTo(flake.y * 4);
      expect(large[i]?.r).toBeCloseTo(flake.r * 4);
    });
  });
});

describe('drawScarfSnow', () => {
  it('paints each flake that shows in snow white with a warm glint, and skips the faded ones', () => {
    const fills: string[] = [];
    const canvas = {
      fillStyle: '',
      globalAlpha: 1,
      beginPath: () => undefined,
      arc: () => undefined,
      fill() {
        fills.push(canvas.fillStyle);
      },
    };
    drawScarfSnow(canvas as unknown as Ctx, [
      { x: 1, y: 1, r: 1, alpha: 1, falling: false },
      { x: 2, y: 2, r: 1, alpha: 0, falling: true },
    ]);
    expect(fills).toEqual(['#eef5fb', '#fff4e2']);
    expect(canvas.globalAlpha).toBe(1);
  });
});
