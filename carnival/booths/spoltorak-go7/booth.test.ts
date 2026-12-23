import { describe, expect, it } from 'vitest';
import booth from './booth';
import { kindOf, PLACES } from './decorations';
import { bundleAt, TIERS } from './didukh';
import { MOTIF } from './embroidery';
import { bend, inClearing, springField, tufts } from './field';
import { birdAt, birdCount, birdKind, FLY_MS, PERCHES } from './garden';
import { HEART, innerGlow, spiritAt, STAR } from './hut';
import { leanFor, outdoors, sheafFor } from './scenes';
import { BUNDLES, DECORATIONS, newStory, SPIRIT_MS, STAGES, type Story } from './story';
import { speckAt } from './touches';

/** A stand-in for the canvas: it takes every call the booth makes, and remembers the colours it filled with. */
class PaintLog {
  readonly fills: string[] = [];
  set fillStyle(colour: unknown) {
    if (typeof colour === 'string') this.fills.push(colour);
  }
  strokeStyle: unknown = '';
  globalAlpha = 1;
  lineWidth = 1;
  font = '';
  textAlign = 'left';
  textBaseline = 'alphabetic';
  createLinearGradient = () => ({ addColorStop: () => undefined });
  drawImage = () => undefined;
  save = () => undefined;
  restore = () => undefined;
  translate = () => undefined;
  scale = () => undefined;
  rotate = () => undefined;
  beginPath = () => undefined;
  closePath = () => undefined;
  moveTo = () => undefined;
  lineTo = () => undefined;
  quadraticCurveTo = () => undefined;
  arc = () => undefined;
  ellipse = () => undefined;
  rect = () => undefined;
  roundRect = () => undefined;
  fill = () => undefined;
  fillRect = () => undefined;
  clip = () => undefined;
  stroke = () => undefined;
  fillText = () => undefined;
}

function fakeCanvas() {
  const canvas = new PaintLog();
  return { ctx: canvas as unknown as CanvasRenderingContext2D, fills: canvas.fills };
}

describe('the booth', () => {
  it('belongs to its folder and stands as a log cabin', () => {
    expect(booth.id).toBe('spoltorak-go7');
    expect(booth.stall).toEqual({ shape: 'cabin', roof: 'gold', trim: 'berry' });
  });

  it('draws the whole year at any size, from the map to a visit, telling it by itself', () => {
    for (const size of [80, 600]) {
      const { ctx, fills } = fakeCanvas();
      for (let time = 0; time < 40_000; time += 250) booth.draw(ctx, size, time);
      booth.draw(ctx, size, 40_100, { x: size / 2, y: size / 3, down: true, presses: 1 });
      expect(fills.every((colour) => /^#[0-9a-f]{6}$/.test(colour))).toBe(true);
    }
  });
});

describe('the didukh', () => {
  it('has a step for every one of its twelve bundles, filled from the bottom', () => {
    expect(TIERS.reduce((sum, [count]) => sum + count, 0)).toBe(BUNDLES);
    expect(bundleAt(0).y).toBeGreaterThan(bundleAt(BUNDLES - 1).y);
    expect(bundleAt(BUNDLES - 1)).toEqual({ x: 0, y: -44, tilt: 0 });
    expect(bundleAt(99)).toEqual({ x: 0, y: -44, tilt: 0 });
  });

  it('has a place for every decoration, hung berries, ribbons and flowers in turn', () => {
    expect(PLACES).toHaveLength(DECORATIONS);
    expect([0, 1, 2, 3].map(kindOf)).toEqual(['viburnum', 'ribbon', 'flower', 'viburnum']);
  });

  it('leans to the pointer, but not too far', () => {
    expect(leanFor({ x: 70, y: 50 }, 0)).toBe(2);
    expect(leanFor({ x: 45, y: 50 }, 0)).toBe(-0.5);
    expect(Math.abs(leanFor(undefined, 1234))).toBeLessThanOrEqual(0.6);
  });

  it('grows with the story: bundles, then legs and decorations, then its inner glow', () => {
    const tying: Story = { ...newStory(0), stage: 'bundles', count: 3, lastAt: 900 };
    expect(sheafFor(tying, 1000, 0)).toMatchObject({ bundles: 3, standing: 0, newest: 100 });
    const decorating: Story = { ...newStory(0), stage: 'decorate', since: 0 };
    expect(sheafFor(decorating, 300, 0)).toMatchObject({
      bundles: 12,
      standing: 0.5,
      newest: null,
    });
    const evening: Story = { ...newStory(0), stage: 'evening', starAt: 0 };
    expect(sheafFor(evening, SPIRIT_MS, 0).inner).toBe(1);
    expect(sheafFor({ ...evening, starAt: null }, SPIRIT_MS, 0).inner).toBe(0);
    expect(sheafFor({ ...newStory(0), stage: 'garden' }, 0, 0).inner).toBeGreaterThan(0);
  });
});

describe('the scenes', () => {
  it('goes inside the hut only for Holy Evening', () => {
    expect(STAGES.filter((stage) => !outdoors({ ...newStory(0), stage }))).toEqual(['evening']);
  });

  it('bends the wheat towards the pointer near it, and leaves the far field to the wind', () => {
    const stalk = { x: 50, y: 60 };
    expect(bend(stalk, 0, { x: 60, y: 60 })).toBeGreaterThan(bend(stalk, 0, undefined));
    expect(bend(stalk, 0, { x: 99, y: 5 })).toBe(bend(stalk, 0, undefined));
  });

  it('cuts the middle of the field for the didukh, and leaves the edges standing', () => {
    expect(inClearing({ x: 0, y: 0 })).toBe(true);
    expect(inClearing({ x: 20, y: 20 })).toBe(false);
    expect(tufts().length).toBeGreaterThan(100);
  });

  it('sprouts in spring, then ripens to gold', () => {
    expect(springField(0)).toEqual({ height: 0, ripe: 0, cut: false });
    expect(springField(0.5).ripe).toBe(0);
    expect(springField(1)).toEqual({ height: 1, ripe: 1, cut: false });
  });

  it('sends the family spirit from the star to the heart of the sheaf', () => {
    const first = spiritAt(0, 4, 0);
    expect(first).toEqual(STAR);
    const nearly = spiritAt(0, 4, SPIRIT_MS * 0.6 - 1);
    expect(nearly?.x).toBeCloseTo(HEART.x, 0);
    expect(spiritAt(0, 4, SPIRIT_MS * 0.6)).toBeNull();
    expect(spiritAt(3, 4, 0)).toBeNull();
    expect(innerGlow(null)).toBe(0);
    expect(innerGlow(0)).toBe(0);
    expect(innerGlow(SPIRIT_MS)).toBe(1);
  });

  it('brings two birds by themselves and one more for each tap', () => {
    expect(birdCount(0)).toBe(2);
    expect(birdCount(3)).toBe(5);
    expect(birdCount(99)).toBe(PERCHES.length);
    expect([0, 1].map(birdKind)).toEqual(['tit', 'bullfinch']);
    expect(birdAt(0, null)).toEqual(PERCHES[0]);
    expect(birdAt(1, 0).x).toBeGreaterThan(100);
    expect(birdAt(1, FLY_MS)).toEqual(PERCHES[1]);
    expect(birdAt(99, null)).toEqual({ x: 50, y: 72 });
  });

  it('throws chaff outwards from the tap, falling as it goes', () => {
    const from = { x: 50, y: 50 };
    const start = speckAt(from, 0, 0);
    const end = speckAt(from, 0, 1);
    expect(Math.hypot(end.x - from.x, end.y - from.y)).toBeGreaterThan(
      Math.hypot(start.x - from.x, start.y - from.y),
    );
  });

  it('stitches each motif as a diamond round its middle', () => {
    expect(MOTIF).toHaveLength(9);
    expect(MOTIF).toContainEqual([0, 0]);
  });
});
