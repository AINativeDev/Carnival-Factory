import { describe, expect, it } from 'vitest';
import booth from './booth';
import { hint, nameOf } from './hud';
import { chase, fade } from './lights';
import { KINDS, LENGTH } from './surprises';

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

describe('the Club Flib booth', () => {
  it('is darkflib’s, standing on the map as a log cabin with a cocoa roof', () => {
    expect(booth.id).toBe('darkflib');
    expect(booth.name).toBe('Club Flib');
    expect(booth.stall).toEqual({ shape: 'cabin', roof: 'cocoa', trim: 'lantern' });
  });

  it('shows its name, the bar and the call to play on the first frame', () => {
    const first = frame(0);
    expect(first.fills).toBeGreaterThan(300);
    expect(first.text).toEqual(expect.arrayContaining(['Club Flib', 'Bar', 'Surprises']));
    expect(first.text).toContain('Tap for a surprise: can you find all five?');
  });

  it('plays a surprise on the first tap, names it, and ticks it off', () => {
    const start = 50_000;
    frame(start - 16, { x: 50, y: 60, presses: 0 });
    const tapped = frame(start, { x: 50, y: 60, presses: 1 });
    expect(tapped.text).toContain('1 of 5 surprises found · tap again');
    expect(tapped.text.some((words) => words.startsWith('Found: '))).toBe(true);
  });

  it('draws every surprise through to its end, until the hunt is won', () => {
    let time = 200_000;
    let won = false;
    frame(time, { x: 50, y: 60, presses: 0 });
    for (let n = 0; n < 40 && !won; n++) {
      time += 400;
      const drawn = frame(time, { x: 30 + n, y: 50, presses: 1 });
      expect(drawn.fills).toBeGreaterThan(300);
      won = drawn.text.some((words) => words.startsWith('All five in'));
      for (const p of [0.1, 0.3, 0.5, 0.7, 0.9]) frame(time + p * 300);
    }
    expect(won).toBe(true);
    const later = frame(time + Math.max(...Object.values(LENGTH)) + 2_000);
    expect(later.text.some((words) => words.startsWith('All five in'))).toBe(true);
  });

  it('says what to do at each moment of the hunt', () => {
    expect(hint({ found: [], tries: 0, done: undefined })).toBe(
      'Tap for a surprise: can you find all five?',
    );
    expect(hint({ found: ['disco', 'log'], tries: 3, done: undefined })).toBe(
      '2 of 5 surprises found · tap again',
    );
    expect(hint({ found: [...KINDS], tries: 7, done: 9_000 })).toBe(
      'All five in 7 taps! Tap to hunt again',
    );
  });

  it('names every surprise in the tally', () => {
    expect(KINDS.map(nameOf)).toEqual(['Sparks', 'Disco', 'Cheers', 'Tumble', 'New log']);
  });

  it('fades each festoon bulb slowly, never fully dark, at its own pace', () => {
    const levels = Array.from({ length: 200 }, (_, n) => fade(n * 50, 3));
    expect(Math.min(...levels)).toBeGreaterThanOrEqual(0.35);
    expect(Math.max(...levels)).toBeLessThanOrEqual(1);
    // A frame later the bulb has barely changed: a fade, not a blink.
    expect(Math.abs(fade(1_016, 3) - fade(1_000, 3))).toBeLessThan(0.05);
    expect(fade(1_000, 3)).not.toBe(fade(1_000, 4));
  });

  it('glides the disco colours from bulb to bulb', () => {
    const now = chase(1_000, 0);
    expect(now.mix).toBeGreaterThanOrEqual(0);
    expect(now.mix).toBeLessThan(1);
    expect(now.from).not.toBe(now.to);
    expect(chase(1_000 + 650, 0).from).toBe(now.to);
  });
});
