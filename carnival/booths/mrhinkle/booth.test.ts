import { describe, expect, it } from 'vitest';
import booth from './booth';
import { armsUp, CROWD, middleOf, noticing } from './crowd';
import { ASCENT, COUNTDOWN, FLIGHT, PAD } from './flight';
import { leverPull } from './mission';
import { DROP_FROM, presentsAt } from './presents';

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

/** Draws one frame of the booth at `time` on a fresh tally, as `size` pixels across. */
function frame(time: number, pointer?: { x: number; y: number; presses: number }, size = 200) {
  const tally = new DrawingTally();
  booth.draw(
    tally as unknown as CanvasRenderingContext2D,
    size,
    time,
    pointer && { ...pointer, down: pointer.presses > 0 },
  );
  return tally;
}

describe('the All Things AI Launchpad', () => {
  it('is mrhinkle’s booth, on a lighthouse stall with an ice roof and gingerbread stripes', () => {
    expect(booth.id).toBe('mrhinkle');
    expect(booth.name).toBe('All Things AI Launchpad');
    expect(booth.stall).toEqual({ shape: 'lighthouse', roof: 'ice', trim: 'gingerbread' });
  });

  it('shows its name, its little sign and what to do, at rest and in flight', () => {
    const rest = frame(100);
    expect(rest.fills).toBeGreaterThan(200);
    expect(rest.text).toContain('All Things AI Launchpad');
    expect(rest.text).toContain('T-minus ten sleeps');
    expect(rest.text).toContain('Tap the rocket to launch it early');
    expect(rest.text).toContain('0');
    const up = frame(100 + COUNTDOWN + ASCENT);
    expect(up.text).toContain('Tap the falling presents to catch them!');
  });

  it('launches when the rocket is tapped, and counts a present caught on the board', () => {
    const start = 200_000;
    frame(start - 50_000);
    frame(start);
    frame(start + 16, { x: PAD.x * 2, y: PAD.y * 2, presses: 1 });
    const since = DROP_FROM + 600;
    const target = presentsAt(since, []).at(0);
    expect(target).toBeDefined();
    if (!target) return;
    const caught = frame(start + 16 + since, { x: target.x * 2, y: target.y * 2, presses: 1 });
    expect(caught.text).toContain('1');
    expect(caught.text).toContain('+1');
    const landed = frame(start + 16 + FLIGHT + 500);
    expect(landed.text).toContain('Tap the rocket to launch it early');
  });
});

describe('the crowd and mission control', () => {
  it('notices the pointer over someone, the nearest of them, and nobody far off', () => {
    const first = CROWD.at(0);
    expect(first).toBeDefined();
    if (!first) return;
    expect(noticing(middleOf(first))).toBe(0);
    expect(noticing({ x: 50, y: 5 })).toBe(-1);
    expect(noticing(undefined)).toBe(-1);
    const pair = [
      { x: 10, y: 20 },
      { x: 13, y: 20 },
    ];
    expect(noticing({ x: 12.5, y: 14.5 }, pair)).toBe(1);
  });

  it('throws its arms up with the cheer, rippling along the row', () => {
    expect(armsUp(0, 0)).toBe(0);
    expect(armsUp(1, 0)).toBe(1);
    expect(armsUp(0.5, 2)).toBeLessThan(armsUp(0.5, 0));
  });

  it('pulls the lever just before liftoff and lets it back after', () => {
    expect(leverPull(-1_000)).toBe(0);
    expect(leverPull(-200)).toBeCloseTo(0.5);
    expect(leverPull(500)).toBe(1);
    expect(leverPull(1_600)).toBeCloseTo(0.5);
    expect(leverPull(3_000)).toBe(0);
  });
});
