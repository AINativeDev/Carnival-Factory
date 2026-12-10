import { describe, expect, it } from 'vitest';
import booth from './booth';
import { hint, litresText } from './hud';
import { APPROACH, swingPeriod } from './ladle';
import { POUR } from './pour';
import { bowlAt } from './pourer';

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

const SIZE = 200;

/** Draws one frame of the booth at `time` on a fresh tally, with the pointer at (x, y) pressed `presses` times. */
function frame(time: number, pointer?: { x: number; y: number; presses: number }) {
  const tally = new DrawingTally();
  const at = pointer && { ...pointer, x: (pointer.x * SIZE) / 100, y: (pointer.y * SIZE) / 100 };
  booth.draw(
    tally as unknown as CanvasRenderingContext2D,
    SIZE,
    time,
    at && { ...at, down: at.presses > 0 },
  );
  return tally;
}

describe('the Feuerzangenbowle booth', () => {
  it('is birgitta410’s, standing as a chalet with a berry roof and cream trim', () => {
    expect(booth.id).toBe('birgitta410');
    expect(booth.name).toBe('Feuerzangenbowle');
    expect(booth.stall).toEqual({ shape: 'chalet', roof: 'berry', trim: 'cream' });
  });

  it('shows its name, the menu and the call to play on the first frame', () => {
    const first = frame(0);
    expect(first.fills).toBeGreaterThan(200);
    expect(first.text).toEqual(
      expect.arrayContaining(['Feuerzangenbowle', 'Punsch ·', 'Kinderpunsch ·', 'Lebkuchen']),
    );
    expect(first.text).toContain('Tap to play Ladle Pour');
  });

  it('plays a pour from the first tap, and the queue says Prost when the sugarloaf is done', () => {
    const start = 100_000;
    expect(frame(start, { x: 50, y: 50, presses: 1 }).text).toContain('Sugarloaf · 0 of 5');
    expect(frame(start + APPROACH, { x: 50, y: 50, presses: 0 }).text).toContain(
      'Tap when the ladle is over the sugar!',
    );
    const poured = start + APPROACH + swingPeriod(0) / 4;
    frame(poured, { x: 50, y: 50, presses: 1 });
    expect(frame(poured + POUR + 3_000, { x: 61, y: 39, presses: 0 }).text).toContain(
      'Soaked! A big flame · 1 of 5',
    );
    expect(frame(poured + POUR + 6_500, { x: 50, y: 50, presses: 0 }).text).toContain('Prost!');
  });

  it('writes litres with a comma for the thousands', () => {
    expect(litresText(0)).toBe('0');
    expect(litresText(600)).toBe('600');
    expect(litresText(9_000)).toBe('9,000');
  });

  it('says what to do at each moment of a round', () => {
    const stage = {
      playing: true,
      pour: undefined,
      ladle: { over: 0, offset: 0, tilt: 0, dip: 0 },
      litres: 0,
      best: 0,
      poured: 0,
      ended: false,
      ready: false,
    };
    expect(hint(stage)).toBe('Sugarloaf · 0 of 5');
    expect(hint({ ...stage, ended: true })).toBe('Prost! Tap to pour again');
    expect(hint({ ...stage, pour: { at: 0, quality: 'small', offset: 0.3 }, poured: 2 })).toBe(
      'A little off: a small flame · 2 of 5',
    );
  });

  it('carries the ladle from the barrel out over the sugarloaf', () => {
    const barrel = bowlAt({ over: 0, offset: 0, tilt: 0, dip: 0 });
    const over = bowlAt({ over: 1, offset: 0, tilt: 0, dip: 0 });
    expect(barrel.x).toBeLessThan(over.x);
    expect(over.x).toBe(50);
    expect(bowlAt({ over: 1, offset: 1, tilt: 0, dip: 0 }).x).toBeGreaterThan(over.x);
  });
});
