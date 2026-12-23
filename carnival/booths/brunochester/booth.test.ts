import { describe, expect, it } from 'vitest';
import { flake, wrap } from './air';
import booth from './booth';
import { HOP, hopHeight } from './customer';
import { ROUND } from './flight';
import { newGame, OVER_HOLD } from './game';
import { hint, secondsLeft } from './hud';
import { leanTowards } from './roof';
import { lookAt } from './vendor';

/** A stand-in drawing context that takes every drawing call and setting, and counts the calls. */
function fakeContext() {
  let calls = 0;
  const count = () => {
    calls++;
  };
  const ctx = {
    createLinearGradient: () => ({ addColorStop: () => undefined }),
    arc: count,
    beginPath: count,
    clip: count,
    closePath: count,
    drawImage: count,
    ellipse: count,
    fill: count,
    fillRect: count,
    fillText: count,
    lineTo: count,
    moveTo: count,
    rect: count,
    restore: count,
    rotate: count,
    roundRect: count,
    save: count,
    scale: count,
    stroke: count,
    transform: count,
    translate: count,
  };
  return { ctx: ctx as unknown as CanvasRenderingContext2D, calls: () => calls };
}

describe('the Churros Booth', () => {
  it('is the booth of its folder, standing on the map as a churro food truck', () => {
    expect(booth.id).toBe('brunochester');
    expect(booth.name).toBe('Churros Booth');
    expect(booth.stall).toEqual({ shape: 'food-truck', roof: 'gingerbread', trim: 'cream' });
  });

  it('draws at rest, under the pointer, through a round and at its end', () => {
    const { ctx, calls } = fakeContext();
    booth.draw(ctx, 400, 1_000);
    booth.draw(ctx, 400, 1_100, { x: 200, y: 200, down: true, presses: 1 });
    booth.draw(ctx, 400, 5_000, { x: 100, y: 100, down: false, presses: 0 });
    booth.draw(ctx, 400, 1_100 + ROUND + 10, undefined);
    expect(calls()).toBeGreaterThan(1_000);
  });
});

describe('the words on the booth', () => {
  it('say what to do at rest, nothing mid-round, and the catch at the end', () => {
    const rest = newGame(0);
    expect(hint(rest, 0)).toBe('Tap to catch the churros!');
    expect(hint({ ...rest, phase: 'playing' }, 0)).toBeUndefined();
    const over = { ...rest, phase: 'over' as const, score: 5, endedAt: 1_000 };
    expect(hint(over, 1_000)).toBe('5 caught!');
    expect(hint(over, 1_000 + OVER_HOLD)).toBe('5 caught! Tap to play again');
  });

  it('count the round’s seconds down to nothing', () => {
    const g = { ...newGame(0), phase: 'playing' as const, roundStart: 0 };
    expect(secondsLeft(g, 0)).toBe(ROUND / 1_000);
    expect(secondsLeft(g, 500)).toBe(ROUND / 1_000);
    expect(secondsLeft(g, ROUND + 5_000)).toBe(0);
  });
});

describe('the characters and the sign', () => {
  it('turn their eyes towards the pointer, no further than they reach', () => {
    expect(lookAt(0, 0, 1, undefined)).toEqual({ x: 0, y: 0 });
    expect(lookAt(0, 0, 1, { x: 0, y: 0 })).toEqual({ x: 0, y: 0 });
    expect(lookAt(0, 0, 1, { x: 10, y: 0 })).toEqual({ x: 1, y: 0 });
    expect(lookAt(0, 0, 1, { x: 0, y: 0.5 })).toEqual({ x: 0, y: 0.5 });
  });

  it('lean the giant churros towards the pointer, a little', () => {
    expect(leanTowards(undefined)).toBe(0);
    expect(leanTowards(50)).toBe(0);
    expect(leanTowards(100)).toBeCloseTo(0.1);
    expect(leanTowards(0)).toBeCloseTo(-0.1);
    expect(leanTowards(70)).toBeCloseTo(0.05);
  });

  it('hop the penguin once for a catch, then let it stand', () => {
    expect(hopHeight(undefined)).toBe(0);
    expect(hopHeight(-1)).toBe(0);
    expect(hopHeight(HOP / 2)).toBeCloseTo(3);
    expect(hopHeight(HOP)).toBe(0);
  });
});

describe('the snow', () => {
  it('wraps round the drawing as it falls', () => {
    expect(wrap(-1, 100)).toBe(99);
    expect(wrap(250, 100)).toBe(50);
    for (let n = 0; n < 26; n++) {
      const p = flake(n, 123_456);
      expect(p.x).toBeGreaterThanOrEqual(0);
      expect(p.x).toBeLessThan(100);
      expect(p.y).toBeGreaterThanOrEqual(0);
      expect(p.y).toBeLessThan(100);
    }
    expect(flake(3, 1_000).y).toBeGreaterThan(flake(3, 0).y);
  });
});
