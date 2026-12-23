import { describe, expect, it } from 'vitest';
import booth from './booth';
import { hintFor } from './hud';
import { BEAT, newOratorio, PHRASE, tap } from './tempo';

/** A canvas that accepts every drawing call, counts them and keeps the text written. */
class DrawingLog {
  calls = 0;
  texts: string[] = [];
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
  bezierCurveTo = this.count;
  arc = this.count;
  ellipse = this.count;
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

describe('the booth', () => {
  it('is the Bach Penguin Oratorio at a chalet with a dark roof and gold trim', () => {
    expect(booth.id).toBe('nhylan');
    expect(booth.name).toBe('Bach Penguin Oratorio');
    expect(booth.stall).toEqual({ shape: 'chalet', roof: 'ink', trim: 'gold' });
  });

  it('plays on its own, follows the pointer and judges a whole round of taps', () => {
    const { log, ctx } = canvas();
    for (let time = 0; time < 6000; time += 125) booth.draw(ctx, 200, time);
    expect(log.texts).toContain('Tap to conduct the oratorio');
    const over = { x: 90, y: 110, down: false, presses: 0 };
    for (let time = 6000; time < 9000; time += 125) booth.draw(ctx, 200, time, over);
    for (let beat = 12; beat < 12 + PHRASE * 2; beat++) {
      booth.draw(ctx, 200, beat * BEAT, { ...over, down: true, presses: 1 });
      booth.draw(ctx, 200, beat * BEAT + 300, over);
    }
    expect(log.calls).toBeGreaterThan(10_000);
    expect(log.texts).toContain('On the beat!');
    expect(log.texts.some((text) => text.startsWith('Bravo!'))).toBe(true);
  });
});

describe('the hint', () => {
  it('invites a tap, counts the beats, and offers another round at the end', () => {
    expect(hintFor(newOratorio(), false)).toBe('Tap to conduct the oratorio');
    expect(hintFor(newOratorio(), true)).toBe('Tap in time with the conductor’s baton');
    let show = tap(newOratorio(), BEAT, { x: 0, y: 0 });
    expect(hintFor(show, true)).toBe(`Beat 1 of ${String(PHRASE)}: tap as the baton falls`);
    for (let n = 2; n <= PHRASE; n++) show = tap(show, BEAT * n + 150, { x: 0, y: 0 });
    expect(hintFor(show, true)).toBe(
      `Bravo! ${String(PHRASE + 1)} of ${String(PHRASE * 2)}. Tap to play again`,
    );
  });
});
