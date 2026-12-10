import { describe, expect, it } from 'vitest';
import booth from './booth';
import { spoutOf } from './barrels';
import { chair, rodTip } from './chairs';
import { notices, wagOf } from './dog';
import { drawnLength } from './fish';
import { castLine, SHOW } from './game';
import { callout } from './hud';
import { LEAP, LEAP_EVERY, leapAt } from './lake';
import { BARREL, BARRELS, CHAIRS, DOG, HOLES } from './layout';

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
  arc = this.ignore;
  ellipse = this.ignore;
  rect = this.ignore;
  roundRect = this.ignore;
  clip = this.ignore;
  strokes = 0;
  stroke = () => {
    this.strokes += 1;
  };
  fillRect = this.ignore;
  drawImage = this.ignore;
  fill = () => {
    this.fills += 1;
  };
  fillText = (words: string) => {
    this.text.push(words);
  };
}

const SIZE = 300;

/** Draws one frame of the booth at `time`, with the pointer at (x, y) in 100 units pressed `presses` times. */
function frame(time: number, x?: number, y?: number, presses = 0) {
  const tally = new DrawingTally();
  const pointer =
    x === undefined || y === undefined
      ? undefined
      : { x: (x * SIZE) / 100, y: (y * SIZE) / 100, down: presses > 0, presses };
  booth.draw(tally as unknown as CanvasRenderingContext2D, SIZE, time, pointer);
  return tally;
}

describe('the Barrel Brews and Fishing booth', () => {
  it('is adomeier’s, standing as a cabin with a pine roof and gold trim', () => {
    expect(booth.id).toBe('adomeier');
    expect(booth.name).toBe('Barrel Brews and Fishing');
    expect(booth.stall).toEqual({ shape: 'cabin', roof: 'pine', trim: 'gold' });
  });

  it('shows its signs, the barrels and what to do on the first frame', () => {
    const first = frame(0);
    expect(first.fills).toBeGreaterThan(300);
    expect(first.text).toEqual(
      expect.arrayContaining([
        'Barrel Brews & Fishing',
        'The stouts are aged. The fish can wait.',
        'Bourbon',
        'Brandy',
        'Wine',
        '0 caught',
        'Tap a barrel to pick your stout',
      ]),
    );
  });

  it('plays from the barrel to the chair to a fish on the board', () => {
    const barrel = BARRELS.at(0) ?? { x: 0, y: 0 };
    const chair = CHAIRS.at(3) ?? { x: 0, y: 0 };
    expect(frame(1000, barrel.x, barrel.y - 5, 1).text).toContain('Bourbon Barrel');
    expect(frame(1500, chair.x, chair.y - 3, 1).text).toContain('Tap your rod to jig the line');
    let jig = 3000;
    while (castLine(0, jig).bite === undefined) jig += 1;
    expect(frame(jig, 50, 40, 1).text).toContain('Jigging... watch the bobber');
    const bite = castLine(0, jig).bite ?? 0;
    expect(frame(bite + 100, 50, 40).text).toContain('Fish on! Tap now!');
    frame(bite + 200, 50, 40, 1);
    const landed = frame(bite + 800, 50, 40);
    expect(landed.text).toContain('1 caught');
    expect(landed.text.some((words) => words.endsWith(' in'))).toBe(true);
    expect(frame(bite + 800 + SHOW, 50, 40).text).toContain('Tap your rod to jig the line');
  });
});

describe('the scene’s small rules', () => {
  it('sends a fish leaping from each hole in turn, now and then', () => {
    expect(leapAt(0)).toEqual({ k: 0, through: 0, species: 'perch' });
    expect(leapAt(LEAP_EVERY + LEAP / 2)).toEqual({ k: 1, through: 0.5, species: 'walleye' });
    expect(leapAt(LEAP + 1)).toBeUndefined();
    expect(leapAt(LEAP_EVERY * HOLES.length)?.k).toBe(0);
  });

  it('has the dog notice a pointer nearby and wag harder for it', () => {
    expect(notices({ x: DOG.x + 3, y: DOG.y })).toBe(true);
    expect(notices({ x: 5, y: 5 })).toBe(false);
    expect(notices(undefined)).toBe(false);
    expect(Math.abs(wagOf(2500, false))).toBeLessThanOrEqual(0.15);
    expect(wagOf(2500, true)).toBeCloseTo(Math.sin(2500 / 110));
    expect(wagOf(100, false)).toBeCloseTo(Math.sin(100 / 110));
  });

  it('draws big fish bigger, but never past a muskie’s length', () => {
    expect(drawnLength(7)).toBeLessThan(drawnLength(30));
    expect(drawnLength(60)).toBe(drawnLength(54));
  });

  it('rises the catch card in and fades it out', () => {
    expect(callout(-1)).toBeUndefined();
    expect(callout(0)).toEqual({ rise: 0, alpha: 1 });
    expect(callout(1000)).toEqual({ rise: 3, alpha: 1 });
    expect(callout(SHOW)?.alpha).toBe(0);
    expect(callout(SHOW + 1)).toBeUndefined();
  });

  it('pours each tap below its barrel, and holds the visitor’s rod higher over the hole', () => {
    const barrel = BARRELS.at(1) ?? { x: 0, y: 0 };
    expect(spoutOf(1).x).toBeCloseTo(barrel.x + 0.4);
    expect(spoutOf(1).y).toBeLessThan(barrel.y + BARREL.rx / 2);
    expect(rodTip(0, 0, true).y).toBeLessThan(rodTip(0, 0, false).y);
    expect(rodTip(0, 2, true).y).toBe(rodTip(0, 0, true).y - 2);
  });

  it('draws a rod with no line into the water once its fish is reeled in', () => {
    const strokesOf = (bobber?: { x: number; y: number }) => {
      const tally = new DrawingTally();
      chair(tally as unknown as CanvasRenderingContext2D, 0, bobber, false, undefined, 0);
      return tally.strokes;
    };
    expect(strokesOf(undefined)).toBe(strokesOf(HOLES.at(0)) - 1);
  });
});
