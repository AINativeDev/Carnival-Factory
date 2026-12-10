import { describe, expect, it } from 'vitest';
import { penguin } from './arcade-corner';
import booth, { buttonFor, buttonsLit } from './booth';
import { JOYSTICK, stickLean } from './cabinet';
import { newGame, stageOf, type Stage, TAP_FADE } from './game';
import { hint, pointerGlow } from './hud';
import { CONTACT, poseAt } from './moves';
import { headTurn } from './player';
import { hum } from './room';
import { fistOf, STAGE_FLOOR } from './screen';
import { bannerText, readoutText } from './screen-text';

/** A stand-in canvas that accepts every drawing call, counting the shapes filled and the words written. */
class DrawingTally {
  fills = 0;
  text: string[] = [];
  fillStyle = '';
  strokeStyle = '';
  globalAlpha = 1;
  lineWidth = 1;
  lineCap = '';
  lineJoin = '';
  font = '';
  textAlign = '';
  textBaseline = '';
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
  stroke = this.ignore;
  strokeText = this.ignore;
  fill = () => {
    this.fills += 1;
  };
  fillRect = () => {
    this.fills += 1;
  };
  fillText = (words: string) => {
    this.text.push(words);
  };
}

const SIZE = 200;

/** Draws one frame of the booth at `time`, with the pointer at (x, y) in 100 units pressed `presses` times. */
function frame(time: number, pointer?: { x: number; y: number; presses: number }) {
  const tally = new DrawingTally();
  const at = pointer && {
    x: (pointer.x * SIZE) / 100,
    y: (pointer.y * SIZE) / 100,
    down: pointer.presses > 0,
    presses: pointer.presses,
  };
  booth.draw(tally as unknown as CanvasRenderingContext2D, SIZE, time, at);
  return tally;
}

const resting: Stage = stageOf(newGame(0), 0);

describe('Neon Arcade', () => {
  it('is the booth of its folder, with a kiosk stall in the arcade colours', () => {
    expect(booth.id).toBe('wmalgadey');
    expect(booth.name).toBe('Neon Arcade');
    expect(booth.stall).toEqual({ shape: 'kiosk', roof: 'violet', trim: 'mint' });
  });

  it('draws the arcade, its sign, its posters and the demo before anyone touches it', () => {
    const first = frame(0);
    expect(first.fills).toBeGreaterThan(400);
    expect(first.text).toEqual(
      expect.arrayContaining([
        'NEON ARCADE',
        'FROST FIGHTERS',
        'DEMO',
        'Tap to play Frost Fighters',
      ]),
    );
  });

  it('starts Combo Rush on a tap, lighting the button on its side', () => {
    frame(10_000, { x: 80, y: 50, presses: 0 });
    const played = frame(10_050, { x: 80, y: 50, presses: 1 });
    expect(played.text).toContain('Tap as the ring closes on the fist!');
    expect(played.text).toContain('COMBO 0  BEST 0');
  });

  it('presses the button on the side of the tap, lit while the tap fades', () => {
    expect([buttonFor(10), buttonFor(50), buttonFor(90)]).toEqual([0, 1, 2]);
    const lit = buttonsLit([{ x: 90, y: 50, at: 0 }], TAP_FADE / 2);
    expect(lit).toEqual([0, 0, 0.5]);
  });

  it('leans the stick and turns the elf towards the pointer', () => {
    expect(stickLean({ x: 100, y: JOYSTICK.y }, 0).x).toBeCloseTo(2.2);
    expect(stickLean(undefined, 0)).toEqual({ x: 0, y: 0 });
    expect(headTurn(undefined)).toBe(0);
    expect(headTurn({ x: 0, y: 50 })).toBe(-1);
  });

  it('lifts the fist high in the uppercut', () => {
    const guard = fistOf(poseAt(undefined), 0);
    const rising = fistOf(poseAt(CONTACT), 0);
    expect(rising.y).toBeLessThan(guard.y);
    expect(guard.y).toBeLessThan(STAGE_FLOOR);
  });

  it('says what to do, the combo and the banners', () => {
    expect(hint(resting)).toBe('Tap to play Frost Fighters');
    const playing = { ...resting, playing: true, combo: 3 };
    expect(hint(playing)).toBe('Combo 3: keep tapping on the beat');
    expect(hint({ ...playing, ended: true })).toBe('Combo 3! Tap to play again');
    expect(readoutText({ ...resting, best: 4 })).toBe('DEMO  BEST 4');
    expect(bannerText({ ...playing, ended: true }, 0)).toBe('GAME OVER');
    expect(bannerText({ ...resting, knockedOut: true }, 0)).toBe('K.O.!');
    expect(bannerText({ ...playing, grade: 'good' }, 10)).toBe('GOOD');
    expect(bannerText({ ...playing, grade: 'perfect' }, 10)).toBe('PERFECT!');
    expect(bannerText({ ...playing, grade: 'perfect' }, 5_000)).toBeUndefined();
  });

  it('hums its neon slowly, never going dark', () => {
    for (let t = 0; t < 10_000; t += 250) expect(hum(t)).toBeGreaterThanOrEqual(0.5);
  });

  it('draws the pointer glow and a cheering penguin only when asked', () => {
    const tally = new DrawingTally();
    const ctx = tally as unknown as CanvasRenderingContext2D;
    pointerGlow(ctx, undefined);
    expect(tally.fills).toBe(0);
    pointerGlow(ctx, { x: 50, y: 50 });
    penguin(ctx, 0, 1, { x: 0, y: 0 });
    expect(tally.fills).toBeGreaterThan(2);
  });
});
