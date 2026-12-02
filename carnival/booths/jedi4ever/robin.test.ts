import { describe, expect, it } from 'vitest';
import type { Ctx } from './brushes';
import { drawRobin, HOP_EVERY, HOP_LENGTH, LOOK_REACH, robinAt, robinFacing } from './robin';

const SIZE = 400;
const seconds = (s: number) => s * 1000;

describe('robinAt', () => {
  it('sits still between hops', () => {
    const settled = HOP_EVERY - 0.5;
    expect(robinAt(SIZE, seconds(settled))).toEqual(robinAt(SIZE, seconds(settled - 1)));
    expect(robinAt(SIZE, seconds(settled)).lift).toBe(0);
  });

  it('lifts off the ground in the middle of a hop and lands at its end', () => {
    expect(robinAt(SIZE, seconds(HOP_EVERY + HOP_LENGTH / 2)).lift).toBeGreaterThan(0);
    expect(robinAt(SIZE, seconds(HOP_EVERY + HOP_LENGTH)).lift).toBe(0);
  });

  it('moves along the base with each hop, every few seconds', () => {
    const before = robinAt(SIZE, seconds(HOP_EVERY - 0.1)).x;
    const after = robinAt(SIZE, seconds(HOP_EVERY + HOP_LENGTH + 0.1)).x;
    expect(Math.abs(after - before)).toBeGreaterThan(SIZE * 0.02);
    expect(HOP_EVERY).toBeGreaterThanOrEqual(2);
    expect(HOP_EVERY).toBeLessThanOrEqual(5);
  });

  it('turns round at the ends and never leaves the base', () => {
    const walk = Array.from({ length: 400 }, (_, i) => robinAt(SIZE, seconds(i * 0.7)));
    for (const spot of walk) {
      expect(spot.x).toBeGreaterThanOrEqual(SIZE * 0.1);
      expect(spot.x).toBeLessThanOrEqual(SIZE * 0.9);
    }
    expect(new Set(walk.map((spot) => spot.heading))).toEqual(new Set([-1, 1]));
  });

  it('starts somewhere sensible before the first frame has a time', () => {
    expect(Number.isFinite(robinAt(SIZE, Number.NaN).x)).toBe(true);
  });
});

describe('robinFacing', () => {
  const robin = { x: 200, y: 350, lift: 0, heading: 1 as const };

  it('faces the way it hops while nobody is near', () => {
    expect(robinFacing(robin, SIZE, undefined)).toEqual({ facing: 1, looking: false });
    const far = { x: 10, y: 10, down: false, presses: 0 };
    expect(robinFacing(robin, SIZE, far)).toEqual({ facing: 1, looking: false });
  });

  it('turns to look at a pointer that comes near, on either side', () => {
    const left = { x: robin.x - SIZE * LOOK_REACH * 0.5, y: robin.y, down: false, presses: 0 };
    expect(robinFacing(robin, SIZE, left)).toEqual({ facing: -1, looking: true });
    const right = { x: robin.x + 20, y: robin.y - 30, down: false, presses: 0 };
    expect(robinFacing(robin, SIZE, right)).toEqual({ facing: 1, looking: true });
  });

  it('keeps its heading when the pointer is straight above it', () => {
    const above = { x: robin.x, y: robin.y - 20, down: false, presses: 0 };
    const back = { ...robin, heading: -1 as const };
    expect(robinFacing(back, SIZE, above)).toEqual({ facing: -1, looking: true });
  });
});

/** Where the robin's eye lands, from a canvas that keeps only the turn and the circles. */
function eyeOf(time: number, pointer?: { x: number; y: number; down: boolean; presses: number }) {
  const ignore = () => undefined;
  const dots: number[] = [];
  let flip = 1;
  const canvas = {
    globalAlpha: 1,
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    save: ignore,
    restore: ignore,
    translate: ignore,
    scale: (x: number) => {
      flip = x;
    },
    arc: (x: number) => {
      dots.push(x * flip);
    },
    beginPath: ignore,
    closePath: ignore,
    moveTo: ignore,
    lineTo: ignore,
    ellipse: ignore,
    fill: ignore,
    stroke: ignore,
  };
  drawRobin(canvas as unknown as Ctx, SIZE, time, pointer);
  return dots;
}

describe('drawRobin', () => {
  it('draws the head on the side the robin looks', () => {
    const rest = robinAt(SIZE, 1000);
    const left = { x: rest.x - 40, y: rest.y - 20, down: false, presses: 0 };
    expect(eyeOf(1000).every((x) => x > 0)).toBe(true);
    expect(eyeOf(1000, left).every((x) => x < 0)).toBe(true);
  });

  it('draws mid-hop too', () => {
    expect(eyeOf(seconds(HOP_EVERY + HOP_LENGTH / 2)).length).toBe(4);
  });
});
