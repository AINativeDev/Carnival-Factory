import { describe, expect, it } from 'vitest';
import booth from './booth';
import { baristaArms, lookAt } from './elves';
import { hintFor, sayingFor } from './hud';
import { slideOf, toppingsFor } from './mug';
import { advance, newGame, OVER_WAIT, SERVE, type Game } from './pour';
import { BURST, flakeAt, pieceAt, wispAt } from './steam';

/**
 * Stands in for the canvas, and for its gradients: it draws nothing, but
 * notes the text it was asked to write, so the booth can be drawn in Node
 * and what it wrote read back.
 */
class StandIn {
  readonly texts: string[] = [];
  fillStyle: unknown;
  strokeStyle: unknown;
  globalAlpha = 1;
  lineWidth = 1;
  lineCap = 'butt';
  font = '';
  textAlign = 'left';
  textBaseline = 'alphabetic';
  fillText(text: string) {
    this.texts.push(text);
  }
  createLinearGradient() {
    return this;
  }
  addColorStop() {}
  save() {}
  restore() {}
  translate() {}
  scale() {}
  transform() {}
  beginPath() {}
  closePath() {}
  moveTo() {}
  lineTo() {}
  arc() {}
  ellipse() {}
  rect() {}
  roundRect() {}
  fill() {}
  stroke() {}
  clip() {}
  fillRect() {}
  setLineDash() {}
  drawImage() {}
}

/** The text the booth writes in a frame at `time`, a square `size` across, with `pointer`. */
function frame(time: number, pointer?: Parameters<typeof booth.draw>[3], size = 400) {
  const canvas = new StandIn();
  booth.draw(canvas as unknown as CanvasRenderingContext2D, size, time, pointer);
  return canvas.texts;
}

describe('Hot Chocolate Booth', () => {
  it('belongs to its owner, and stands on the map as a cocoa food truck', () => {
    expect(booth.id).toBe('sk01');
    expect(booth.name).toBe('Hot Chocolate Booth');
    expect(booth.stall).toEqual({ shape: 'food-truck', roof: 'cocoa', trim: 'cream' });
  });

  it('says what it is and invites a tap at rest, then plays a round to its card', () => {
    const rest = frame(0);
    expect(rest).toEqual(
      expect.arrayContaining(['HOT CHOCOLATE', 'Perfect Pour', 'Tap to pour your own!']),
    );
    const press = { x: 200, y: 200, down: true, presses: 1 };
    expect(frame(1_000, press)).toContain('Tap to stop at the gold line');
    let texts: string[] = [];
    for (let time = 1_050; time < 30_000; time += 250)
      texts = frame(time, { ...press, down: false, presses: 0 });
    expect(texts).toContain('Round over!');
  });
});

describe('the scene’s motion', () => {
  it('raises steam that leans towards the pointer and fades at both ends', () => {
    const still = wispAt(0, 2_000, 0);
    const leaning = wispAt(0, 2_000, 1);
    expect(leaning.sway).toBeGreaterThan(still.sway);
    expect(wispAt(0, 0, 0).alpha).toBeCloseTo(0);
  });

  it('lets snow fall down the square and come round again', () => {
    const now = flakeAt(3, 1_000);
    expect(flakeAt(3, 1_500).y).toBeGreaterThan(now.y);
    for (let time = 0; time < 60_000; time += 997) {
      const flake = flakeAt(7, time);
      expect(flake.y).toBeGreaterThanOrEqual(-5);
      expect(flake.y).toBeLessThan(105);
    }
  });

  it('flings a tap’s sprinkles outwards, then lets them go', () => {
    const early = pieceAt(0, 100, 50, 50);
    const late = pieceAt(0, 600, 50, 50);
    expect(early && late && Math.abs(late.x - 50) > Math.abs(early.x - 50)).toBe(true);
    expect(pieceAt(0, BURST, 50, 50)).toBeUndefined();
    expect(pieceAt(0, -1, 50, 50)).toBeUndefined();
  });
});

describe('the mug and the elves', () => {
  const playing = (): Game => advance(newGame(0), 1_000, { x: 0, y: 0, down: true, presses: 1 });

  it('slides each mug in, and out once it has been served', () => {
    const game = playing();
    expect(slideOf(game, game.pourStart).dx).toBeLessThan(0);
    expect(slideOf(game, game.pourStart + 1_000).dx).toBe(0);
    const served = { ...game, stoppedAt: 2_000 };
    expect(slideOf(served, 2_000 + SERVE).dx).toBeGreaterThan(0);
    expect(slideOf(served, 2_000 + SERVE).alpha).toBe(0);
  });

  it('tops the better cups more richly', () => {
    expect(toppingsFor('perfect')).toEqual({ marshmallows: 3, cream: true, cane: true });
    expect(toppingsFor('great').marshmallows).toBe(2);
    expect(toppingsFor('good').marshmallows).toBe(1);
    expect(toppingsFor('spill').marshmallows).toBe(0);
    expect(sayingFor('perfect').text).toBe('Perfect!');
    expect(sayingFor('spill').text).toBe('Spilled!');
  });

  it('turns the elves’ eyes to the pointer, and the barista cheers a fine pour', () => {
    expect(lookAt(10, 10, undefined)).toEqual({ x: 0, y: 0 });
    expect(lookAt(10, 10, { x: 40, y: 10 })).toEqual({ x: 1, y: 0 });
    const cheered = { ...playing(), stoppedAt: 2_000, verdict: 'perfect' as const };
    expect(baristaArms(cheered, 2_200).happy).toBe(true);
    expect(baristaArms(cheered, 2_200).right).toBeGreaterThan(0.8);
  });

  it('hints at what a tap does now', () => {
    const game = playing();
    expect(hintFor(game, 1_000)).toBe('Tap to stop at the gold line');
    expect(hintFor({ ...game, stoppedAt: 2_000 }, 2_100)).toBeUndefined();
    const over = { ...game, mode: 'over' as const, overAt: 5_000 };
    expect(hintFor(over, 5_100)).toBeUndefined();
    expect(hintFor(over, 5_000 + OVER_WAIT)).toBe('Tap to pour again');
  });
});
