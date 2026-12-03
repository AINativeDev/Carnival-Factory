import { describe, expect, it } from 'vitest';
import type { Ctx } from './brushes';
import { drawRobin, LOOK_REACH, ROBIN_CYCLE, robinAt, robinLook } from './robin';

describe('robinAt', () => {
  it('is out of sight for part of every cycle, so it comes by every few seconds', () => {
    const seen = Array.from({ length: 90 }, (_, i) => robinAt(100, (i / 90) * ROBIN_CYCLE));
    expect(seen.some((robin) => robin === undefined)).toBe(true);
    expect(seen.some((robin) => robin !== undefined)).toBe(true);
    expect(ROBIN_CYCLE).toBeGreaterThanOrEqual(5);
    expect(ROBIN_CYCLE).toBeLessThanOrEqual(15);
  });

  it('comes back the same way each cycle, from the time alone', () => {
    const first = robinAt(100, 1.3);
    const again = robinAt(100, 1.3 + ROBIN_CYCLE * 2);
    expect(again?.heading).toBe(first?.heading);
    expect(again?.x).toBeCloseTo(first?.x ?? Number.NaN);
    expect(again?.y).toBeCloseTo(first?.y ?? Number.NaN);
    expect(again?.lift).toBeCloseTo(first?.lift ?? Number.NaN);
    expect(again?.seconds).toBeCloseTo(first?.seconds ?? Number.NaN);
  });

  it('crosses the whole bottom edge, from one side to the other', () => {
    const xs = Array.from({ length: 200 }, (_, i) => robinAt(100, (i / 200) * ROBIN_CYCLE)?.x);
    const placed = xs.filter((x): x is number => x !== undefined);
    expect(Math.min(...placed)).toBeLessThan(5);
    expect(Math.max(...placed)).toBeGreaterThan(95);
  });

  it('walks one way on one pass and back the other on the next', () => {
    const first = robinAt(100, 1);
    const second = robinAt(100, 1 + ROBIN_CYCLE);
    expect(first?.heading).toBe(1);
    expect(second?.heading).toBe(-1);
    expect(second?.x).toBeCloseTo(100 - (first?.x ?? 0));
  });

  it('hops: off the ground mid-hop and back down between hops', () => {
    const lifts = Array.from({ length: 60 }, (_, i) => robinAt(100, 1 + i * 0.02)?.lift ?? 0);
    expect(Math.max(...lifts)).toBeGreaterThan(1);
    expect(Math.min(...lifts)).toBe(0);
  });

  it('stays still on the ground between hops and only moves while in the air', () => {
    const grounded = Array.from({ length: 60 }, (_, i) => robinAt(100, 1 + i * 0.02)).filter(
      (robin) => robin?.lift === 0,
    );
    expect(grounded.length).toBeGreaterThan(1);
  });

  it('stands on the bottom edge of the scene, scaled with the square', () => {
    const small = robinAt(100, 1);
    const large = robinAt(400, 1);
    expect(small?.y).toBeGreaterThan(80);
    expect(large?.y).toBeCloseTo((small?.y ?? 0) * 4);
    expect(large?.x).toBeCloseTo((small?.x ?? 0) * 4);
  });
});

describe('robinLook', () => {
  const robin = { x: 50, y: 88, lift: 0, heading: 1 as const, seconds: 1 };

  it('looks where it is going while nobody is near', () => {
    expect(robinLook(robin, 100)).toEqual({ facing: 1, tilt: 0 });
    expect(robinLook(robin, 100, { x: 50, y: 10, down: false, presses: 0 })).toEqual({
      facing: 1,
      tilt: 0,
    });
  });

  it('turns to face a pointer that comes near behind it', () => {
    const look = robinLook(robin, 100, { x: 40, y: 80, down: false, presses: 0 });
    expect(look.facing).toBe(-1);
    expect(look.tilt).toBeGreaterThan(0);
  });

  it('keeps facing ahead when the pointer is near in front, and cocks its head up at it', () => {
    const look = robinLook(robin, 100, { x: 60, y: 70, down: false, presses: 0 });
    expect(look.facing).toBe(1);
    expect(look.tilt).toBeGreaterThan(0);
    expect(look.tilt).toBeLessThanOrEqual(0.8);
  });

  it('notices the pointer only within its reach, scaled with the square', () => {
    const edge = LOOK_REACH * 100;
    const near = robinLook(robin, 100, { x: 50 - edge + 1, y: 88, down: false, presses: 0 });
    const far = robinLook(robin, 100, { x: 50 - edge - 1, y: 88, down: false, presses: 0 });
    expect(near.facing).toBe(-1);
    expect(far.facing).toBe(1);
  });
});

/** The arcs a robin paints, on a canvas that keeps only those. */
function arcs(size: number, look: { facing: 1 | -1; tilt: number }): number[][] {
  const kept: number[][] = [];
  const ignore = () => undefined;
  const canvas = {
    fillStyle: '',
    globalAlpha: 1,
    save: ignore,
    restore: ignore,
    beginPath: ignore,
    closePath: ignore,
    moveTo: ignore,
    lineTo: ignore,
    fill: ignore,
    ellipse: (x: number, y: number) => kept.push([x, y]),
    arc: (x: number, y: number, r: number) => kept.push([x, y, r]),
  };
  const robin = robinAt(size, 1);
  if (robin) drawRobin(canvas as unknown as Ctx, size, robin, look);
  return kept;
}

describe('drawRobin', () => {
  it('scales the whole bird with the square', () => {
    const small = arcs(100, { facing: 1, tilt: 0 });
    const large = arcs(400, { facing: 1, tilt: 0 });
    expect(small.length).toBeGreaterThan(2);
    small.forEach((arc, i) => {
      arc.forEach((value, j) => {
        expect(large[i]?.[j]).toBeCloseTo(value * 4);
      });
    });
  });

  it('turns its head when it looks the other way', () => {
    expect(arcs(100, { facing: -1, tilt: 0.4 })).not.toEqual(arcs(100, { facing: 1, tilt: 0 }));
  });
});
