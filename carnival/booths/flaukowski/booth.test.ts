import { describe, expect, it } from 'vitest';
import { ARTIFACTS } from './artifacts';
import booth from './booth';
import { delight, gaze, ghostAt } from './characters';
import { brightness, CRYSTAL, crystalAt } from './crystal';
import { risen } from './reveal';
import { AWNING_TOP, SHELF_ICON, shelfSpot } from './wagon';
import { awningHem } from './wagon-parts';

/** A stand-in canvas that accepts every drawing call, counting the shapes filled and the words written. */
class DrawingTally {
  fills = 0;
  text: string[] = [];
  fillStyle = '';
  strokeStyle = '';
  globalAlpha = 1;
  lineWidth = 1;
  lineCap = '';
  font = '';
  textAlign = '';
  textBaseline = '';
  createLinearGradient() {
    return { addColorStop: () => undefined };
  }
  private ignore = () => undefined;
  save = this.ignore;
  restore = this.ignore;
  translate = this.ignore;
  rotate = this.ignore;
  scale = this.ignore;
  transform = this.ignore;
  beginPath = this.ignore;
  closePath = this.ignore;
  moveTo = this.ignore;
  lineTo = this.ignore;
  quadraticCurveTo = this.ignore;
  bezierCurveTo = this.ignore;
  arc = this.ignore;
  ellipse = this.ignore;
  rect = this.ignore;
  roundRect = this.ignore;
  clip = this.ignore;
  stroke = this.ignore;
  fillRect = this.ignore;
  fill = () => {
    this.fills += 1;
  };
  fillText = (words: string) => {
    this.text.push(words);
  };
}

function drawingTally() {
  const counts = new DrawingTally();
  return { counts, ctx: counts as unknown as CanvasRenderingContext2D };
}

describe('the booth', () => {
  it('is flaukowski’s wagon, standing as a food truck with a violet roof', () => {
    expect(booth.id).toBe('flaukowski');
    expect(booth.name).toBe('Kannaka Artifact Exchange');
    expect(booth.stall).toEqual({ shape: 'food-truck', roof: 'violet', trim: 'gold' });
  });

  it('draws its sign and a full scene at rest, and an artifact’s story after a tap', () => {
    const rest = drawingTally();
    booth.draw(rest.ctx, 300, 1_000);
    expect(rest.counts.fills).toBeGreaterThan(200);
    expect(rest.counts.text).toContain('Kannaka Artifact Exchange');
    expect(rest.counts.text).toContain('Tap the crystal to summon an artifact');
    const tapped = drawingTally();
    booth.draw(tapped.ctx, 300, 1_100, { x: 150, y: 150, down: true, presses: 1 });
    const named = ARTIFACTS.find((one) => tapped.counts.text.includes(one.name));
    expect(named).toBeDefined();
    expect(tapped.counts.text).toContain(named?.story[0] ?? 'no story');
  });
});

describe('the crystal', () => {
  it('bobs where it floats with nobody near, and leans a little towards the pointer', () => {
    expect(crystalAt(0, undefined)).toEqual(CRYSTAL);
    const leaning = crystalAt(0, { x: CRYSTAL.x + 50, y: CRYSTAL.y });
    expect(leaning.x).toBeCloseTo(CRYSTAL.x + 2);
    expect(crystalAt(0, { x: CRYSTAL.x + 5, y: CRYSTAL.y }).x).toBeCloseTo(CRYSTAL.x + 0.5);
    expect(crystalAt(0, CRYSTAL)).toEqual(CRYSTAL);
  });

  it('shines brighter as the pointer comes close', () => {
    expect(brightness(undefined)).toBe(1);
    expect(brightness(CRYSTAL)).toBeCloseTo(1.6);
    expect(brightness({ x: CRYSTAL.x + 15, y: CRYSTAL.y })).toBeCloseTo(1.3);
    expect(brightness({ x: 0, y: 0 })).toBe(1);
  });
});

describe('the shopkeepers', () => {
  it('watch the pointer, never looking further than their eyes can turn', () => {
    expect(gaze({ x: 0, y: 0 }, undefined, 1)).toEqual({ x: 0, y: 0 });
    expect(gaze({ x: 0, y: 0 }, { x: 30, y: 40 }, 1)).toEqual({ x: 0.6, y: 0.8 });
    expect(gaze({ x: 5, y: 5 }, { x: 5, y: 5 }, 1)).toEqual({ x: 0, y: 0 });
  });

  it('are delighted at once by a summoning, and calm down over a second and a half', () => {
    expect(delight(undefined)).toBe(0);
    expect(delight(-5)).toBe(0);
    expect(delight(0)).toBe(1);
    expect(delight(750)).toBeCloseTo(0.5);
    expect(delight(5_000)).toBe(0);
  });

  it('let the ghost follow the pointer a little, and loop back to where it began', () => {
    const away = ghostAt(0, undefined, 0);
    expect(ghostAt(0, { x: away.x + 100, y: away.y }, 0).x).toBeCloseTo(away.x + 6);
    expect(ghostAt(0, undefined, 1).x).toBeCloseTo(away.x);
    expect(ghostAt(0, undefined, 1).y).toBeCloseTo(away.y);
    expect(ghostAt(0, undefined, 0.5).y).toBeLessThan(away.y);
  });
});

describe('the wagon and its reveals', () => {
  it('gives every artifact its own place on the two shelves', () => {
    const places = ARTIFACTS.map((_, n) => shelfSpot(n));
    expect(new Set(places.map((p) => `${String(p.u)},${String(p.z)}`)).size).toBe(ARTIFACTS.length);
    expect(shelfSpot(0).z).toBeGreaterThan(shelfSpot(6).z);
  });

  it('keeps every artifact on the upper shelf clear of the awning over it', () => {
    const tallest = Math.max(...ARTIFACTS.map((_, n) => shelfSpot(n).z));
    expect(tallest + SHELF_ICON).toBeLessThan(awningHem(AWNING_TOP));
  });

  it('raises an artifact quickly at first and slows as it arrives', () => {
    expect(risen(100, 100)).toBe(0);
    expect(risen(100, 550)).toBeGreaterThan(0.5);
    expect(risen(100, 5_000)).toBe(1);
  });
});
