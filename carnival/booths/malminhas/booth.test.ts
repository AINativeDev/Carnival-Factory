import { describe, expect, it } from 'vitest';
import booth, { nearWindow } from './booth';
import { newPond, TRIES } from './fishing';
import { hintFor, verdictWords } from './hud';
import { WINDOW } from './igloo';
import { fishUnderIce, onLake } from './lake';
import { HOLE, LAKE, STAND } from './layout';
import { FLAKES, flakeAt } from './sky';
import { biteAt, BITE, FISH_FROM } from './trip';

/** A canvas that accepts every drawing call, counting them and keeping the words written. */
class DrawingLog {
  calls = 0;
  texts: string[] = [];
  fillStyle: unknown = '';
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
  private count = () => {
    this.calls += 1;
  };
  fillText = (text: string) => {
    this.texts.push(text);
  };
  save = this.count;
  restore = this.count;
  translate = this.count;
  rotate = this.count;
  scale = this.count;
  beginPath = this.count;
  closePath = this.count;
  moveTo = this.count;
  lineTo = this.count;
  quadraticCurveTo = this.count;
  arc = this.count;
  ellipse = this.count;
  rect = this.count;
  roundRect = this.count;
  clip = this.count;
  fill = this.count;
  stroke = this.count;
  fillRect = this.count;
}

function canvas() {
  const log = new DrawingLog();
  return { log, ctx: log as unknown as CanvasRenderingContext2D };
}

const SIZE = 200;
/** The pointer at (x, y) in the booth's 0 to 100 units, pressed `presses` times. */
const pointerAt = (x: number, y: number, presses = 0) => ({
  x: (x / 100) * SIZE,
  y: (y / 100) * SIZE,
  down: presses > 0,
  presses,
});

describe('Igloo Home', () => {
  it('is an igloo on the map', () => {
    expect(booth.id).toBe('malminhas');
    expect(booth.name).toBe('Igloo Home');
    expect(booth.stall?.shape).toBe('igloo');
  });

  it('draws trip after trip on its own, with its name and a hint', () => {
    const { log, ctx } = canvas();
    for (let time = 0; time < 45_000; time += 40) booth.draw(ctx, SIZE, time);
    expect(log.calls).toBeGreaterThan(1_000);
    expect(log.texts).toContain('Igloo Home');
    expect(log.texts).toContain('Tap when the bobber dips to land a fish');
  });

  it('lands a fish for a tap on the dip, and says so over the hole', () => {
    const { log, ctx } = canvas();
    // Time back at 0 starts a fresh visit, whatever an earlier test played.
    booth.draw(ctx, SIZE, 0);
    const bite = biteAt(newPond(0).trip, 0) + BITE / 2;
    for (let time = 40; time < bite; time += 40) booth.draw(ctx, SIZE, time, pointerAt(80, 72));
    log.texts = [];
    booth.draw(ctx, SIZE, bite, pointerAt(HOLE.x, HOLE.y, 1));
    for (let time = bite + 40; time < bite + 3_000; time += 40)
      booth.draw(ctx, SIZE, time, pointerAt(WINDOW.x, WINDOW.y));
    expect(log.texts).toContain(verdictWords('caught'));
    expect(log.texts).toContain(`Fish 1 / ${String(TRIES)}`);
  });

  it('has a word for every way a cast can go', () => {
    expect(verdictWords('caught')).toBe('Got one!');
    expect(verdictWords('early')).toBe('Too soon! It swam off');
    expect(verdictWords('gone')).toBe('It got away!');
  });

  it('brightens the window as the pointer comes near it', () => {
    expect(nearWindow(undefined)).toBe(0);
    expect(nearWindow(WINDOW)).toBe(1);
    expect(nearWindow({ x: WINDOW.x + 10, y: WINDOW.y })).toBeCloseTo(0.6);
    expect(nearWindow({ x: 95, y: 95 })).toBe(0);
  });
});

describe('the lake', () => {
  it('knows the ice from the snow round it', () => {
    expect(onLake(HOLE)).toBe(true);
    expect(onLake(STAND)).toBe(true);
    expect(onLake({ x: 20, y: 60 })).toBe(false);
  });

  it('keeps its fish under the ice, and draws them to the pointer over it', () => {
    for (let time = 0; time < 30_000; time += 500)
      for (let n = 0; n < 3; n++) expect(onLake(fishUnderIce(n, time))).toBe(true);
    const alone = fishUnderIce(0, 1_000);
    const drawn = fishUnderIce(0, 1_000, { x: LAKE.x + 15, y: LAKE.y });
    expect(Math.abs(drawn.x - (LAKE.x + 15))).toBeLessThan(Math.abs(alone.x - (LAKE.x + 15)));
    expect(fishUnderIce(0, 1_000, { x: 5, y: 5 })).toEqual(alone);
  });
});

describe('the sky and the hints', () => {
  it('lets the snow fall slowly down the whole square', () => {
    for (let n = 0; n < FLAKES; n++) {
      const flake = flakeAt(n, 12_345);
      expect(flake.x).toBeGreaterThanOrEqual(0);
      expect(flake.x).toBeLessThan(100);
      expect(flake.y).toBeGreaterThanOrEqual(-2);
      expect(flake.y).toBeLessThan(102);
    }
    expect(flakeAt(0, 1_000).y).toBeGreaterThan(flakeAt(0, 0).y);
  });

  it('says what to do next, for whoever is there', () => {
    const pond = newPond(0);
    expect(hintFor(pond, false, 0)).toBe('Tap when the bobber dips to land a fish');
    expect(hintFor(pond, true, 0)).toBe('Watch the hole: tap when the bobber dips');
    expect(hintFor(pond, true, FISH_FROM + 10)).toBe('Wait for it... tap when the bobber dips!');
    expect(hintFor({ ...pond, casts: TRIES, caught: 3 }, true, 0)).toBe(
      `3 of ${String(TRIES)} landed! Tap to fish again`,
    );
  });
});
