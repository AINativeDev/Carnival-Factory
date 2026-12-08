import { describe, expect, it } from 'vitest';
import booth from './booth';
import {
  AUTO,
  advance,
  BLEND,
  LAP,
  leadAngle,
  newRink,
  onMark,
  type Rink,
  SHOW,
  showWeight,
  skaterAt,
  SKATERS,
  tapRink,
  treeFlare,
  TRIES,
} from './rink-show';

/** A canvas that accepts every drawing call and counts the ones made. */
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
  createRadialGradient() {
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

/** The first time from `from` when the gold skater is over the star, or off it. */
function findTime(from: number, wantOnMark: boolean) {
  let time = from;
  while (onMark(time) !== wantOnMark) time += 10;
  return time;
}

describe('the booth', () => {
  it('is the Rockefeller rink at a dark green and gold market stall', () => {
    expect(booth.id).toBe('kenprole');
    expect(booth.name).toBe('Rockefeller Center Christmas Rink');
    expect(booth.stall).toEqual({ shape: 'stall', roof: 'pineDark', trim: 'gold' });
  });

  it('draws frame after frame, on its own and under a pointer, with the cocoa sign', () => {
    const { log, ctx } = canvas();
    for (let time = 0; time < 30_000; time += 250) booth.draw(ctx, 200, time);
    const press = { x: 100, y: 140, down: true, presses: 1 };
    for (let time = 30_000; time < 60_000; time += 250)
      booth.draw(ctx, 200, time, time % 1000 === 0 ? press : { ...press, presses: 0 });
    expect(log.calls).toBeGreaterThan(10_000);
    expect(log.texts).toEqual(expect.arrayContaining(['No double axels', 'before cocoa']));
    expect(log.texts.some((text) => text.startsWith('Perfect') || text === 'Missed it!')).toBe(
      true,
    );
  });
});

describe('the skaters', () => {
  it('lap the rink once every LAP, the gold skater over the star now and then', () => {
    expect(leadAngle(0)).toBeCloseTo(leadAngle(LAP));
    const on = findTime(0, true);
    expect(onMark(findTime(on, false))).toBe(false);
  });

  it('glide on the loop until a figure-eight blends in and out again', () => {
    const rink = tapRink(newRink(), 1000);
    expect(showWeight(rink, 999)).toBe(0);
    expect(showWeight(rink, 1000 + BLEND / 2)).toBeGreaterThan(0);
    expect(showWeight(rink, 1000 + SHOW / 2)).toBe(1);
    expect(showWeight(rink, 1000 + SHOW + 1)).toBe(0);
    const before = skaterAt(0, newRink(), 1000 + SHOW / 2);
    const during = skaterAt(0, rink, 1000 + SHOW / 2);
    expect(during.spin).toBe(1);
    expect(before.spin).toBe(0);
    expect(Math.hypot(during.gx - before.gx, during.gy - before.gy)).toBeGreaterThan(0.5);
  });

  it('keep apart from each other round the loop', () => {
    const rink = newRink();
    const places = Array.from({ length: SKATERS }, (_, n) => skaterAt(n, rink, 5000));
    for (const [n, a] of places.entries())
      for (const b of places.slice(n + 1))
        expect(Math.hypot(a.gx - b.gx, a.gy - b.gy)).toBeGreaterThan(2);
  });
});

describe('a tap', () => {
  it('scores a perfect spin over the star and a miss away from it', () => {
    const on = findTime(0, true);
    const hit = tapRink(newRink(), on);
    expect(hit).toMatchObject({ tries: 1, perfect: 1, best: 1 });
    expect(hit.verdict).toEqual({ at: on, perfect: true });
    const off = findTime(0, false);
    expect(tapRink(newRink(), off)).toMatchObject({ tries: 1, perfect: 0 });
  });

  it('does nothing more while a figure-eight is going', () => {
    const rink = tapRink(newRink(), 1000);
    expect(tapRink(rink, 1000 + SHOW / 2)).toEqual(rink);
  });

  it('ends a round after TRIES spins, and the next tap starts a fresh one', () => {
    let rink: Rink = newRink();
    let time = 0;
    for (let n = 0; n < TRIES; n++) {
      time = findTime(time + SHOW + 10, true);
      rink = tapRink(rink, time);
    }
    expect(rink).toMatchObject({ tries: TRIES, perfect: TRIES, best: TRIES });
    const again = tapRink(rink, time + SHOW + 10);
    expect(again).toMatchObject({ tries: 0, perfect: 0, best: TRIES, verdict: null });
    expect(again.showAt).toBe(time + SHOW + 10);
  });

  it('brightens the tree smoothly, from wherever it was, never in a jump', () => {
    let rink = tapRink(newRink(), 1000);
    expect(treeFlare(rink, 1000)).toBe(0);
    expect(treeFlare(rink, 1000 + SHOW / 2)).toBe(1);
    const fading = 1000 + SHOW + 300;
    const level = treeFlare(rink, fading);
    expect(level).toBeGreaterThan(0);
    expect(level).toBeLessThan(1);
    rink = tapRink(rink, fading);
    expect(treeFlare(rink, fading)).toBeCloseTo(level);
    expect(treeFlare(rink, fading + SHOW / 2)).toBe(1);
    expect(treeFlare(rink, fading + SHOW + 10_000)).toBe(0);
  });
});

describe('a frame', () => {
  it('turns this frame presses into one tap, and remembers where it landed', () => {
    const rink = advance(newRink(), 1000, { x: 50, y: 60, down: true, presses: 3 }, 200);
    expect(rink.showAt).toBe(1000);
    expect(rink.tries).toBe(1);
    expect(rink.spark).toEqual({ x: 25, y: 30, at: 1000 });
    const held = advance(rink, 1100, { x: 50, y: 60, down: false, presses: 0 }, 200);
    expect(held).toEqual({ ...rink, last: 1100 });
  });

  it('puts on a figure-eight by itself now and then when nobody is there, unjudged', () => {
    const quiet = advance(newRink(), AUTO - 1, undefined, 200);
    expect(quiet.showAt).toBeNull();
    const show = advance(quiet, AUTO + 1, undefined, 200);
    expect(show.showAt).toBe(AUTO);
    expect(show.tries).toBe(0);
    expect(advance(show, AUTO * 2, undefined, 200).showAt).toBe(AUTO);
  });

  it('times the shows nobody calls for from time, whichever frames were drawn', () => {
    const quiet = (rink: Rink, time: number) => advance(rink, time, undefined, 200);
    const late = quiet(quiet(newRink(), AUTO + 1), AUTO * 2 + 900);
    expect(late.showAt).toBe(AUTO * 2);
    expect(quiet(quiet(quiet(newRink(), AUTO + 1), AUTO * 2 + 2), AUTO * 2 + 900)).toEqual(late);
  });

  it('starts over when time runs backwards', () => {
    const rink = advance(newRink(), 5000, { x: 1, y: 1, down: true, presses: 1 }, 200);
    expect(advance(rink, 10, undefined, 200)).toEqual(newRink());
  });
});
