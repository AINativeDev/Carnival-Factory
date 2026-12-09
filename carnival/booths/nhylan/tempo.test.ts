import { describe, expect, it } from 'vitest';
import {
  advance,
  BEAT,
  beatOffset,
  beatPhase,
  GOOD,
  judge,
  newOratorio,
  PERFECT,
  PHRASE,
  steepleFill,
  swell,
  tap,
} from './tempo';

const here = { x: 50, y: 50 };

describe('the beat', () => {
  it('falls every BEAT, and says how far a moment is from the nearest one', () => {
    expect(beatOffset(0)).toBe(0);
    expect(beatOffset(BEAT * 3 + 40)).toBe(40);
    expect(beatOffset(BEAT * 3 - 40)).toBe(-40);
    expect(beatPhase(BEAT * 2)).toBe(0);
    expect(beatPhase(BEAT * 2 + BEAT / 4)).toBeCloseTo(0.25);
  });

  it('judges a tap on the beat perfect, near it good, and away from it off', () => {
    expect(judge(BEAT * 5 + PERFECT)).toBe('perfect');
    expect(judge(BEAT * 5 - PERFECT - 1)).toBe('good');
    expect(judge(BEAT * 5 + GOOD)).toBe('good');
    expect(judge(BEAT * 5 + GOOD + 1)).toBe('off');
  });
});

describe('a tap', () => {
  it('scores two for perfect, one for good and none off the beat, with the streak', () => {
    let show = tap(newOratorio(), BEAT * 4, here);
    expect(show).toMatchObject({ taps: 1, score: 2, streak: 1, best: 2 });
    expect(show.verdict).toEqual({ kind: 'perfect', at: BEAT * 4, x: 50, y: 50 });
    show = tap(show, BEAT * 5 + GOOD, here);
    expect(show).toMatchObject({ taps: 2, score: 3, streak: 2 });
    show = tap(show, BEAT * 6 + BEAT / 2, here);
    expect(show).toMatchObject({ taps: 3, score: 3, streak: 0 });
  });

  it('counts once on each beat, so a flurry of taps does not score twice', () => {
    const show = tap(newOratorio(), BEAT * 4, here);
    expect(tap(show, BEAT * 4 + 30, here)).toEqual(show);
  });

  it('ends the round after a PHRASE, and the next tap starts a fresh one', () => {
    let show = newOratorio();
    for (let n = 1; n <= PHRASE; n++) show = tap(show, BEAT * n, here);
    expect(show).toMatchObject({ taps: PHRASE, score: PHRASE * 2, best: PHRASE * 2 });
    const again = tap(show, BEAT * (PHRASE + 1) + BEAT / 2, here);
    expect(again).toMatchObject({ taps: 1, score: 0, streak: 0, best: PHRASE * 2 });
  });
});

describe('the steeple and the choir', () => {
  it('fill the steeple with the score so far, and keep it full once the round is sung', () => {
    expect(steepleFill(newOratorio())).toBe(0);
    const show = tap(newOratorio(), BEAT, here);
    expect(steepleFill(show)).toBeCloseTo(2 / (PHRASE * 2));
  });

  it('swell for a moment after a perfect tap, and not after a miss', () => {
    const show = tap(newOratorio(), BEAT, here);
    expect(swell(show, BEAT)).toBe(1);
    expect(swell(show, BEAT + 250)).toBeCloseTo(0.5);
    expect(swell(show, BEAT + 1000)).toBe(0);
    expect(swell(tap(newOratorio(), BEAT / 2, here), BEAT / 2)).toBe(0);
    expect(swell(newOratorio(), 0)).toBe(0);
  });
});

describe('a frame', () => {
  it('turns its presses into one tap where the pointer is, in 0 to 100 units', () => {
    const show = advance(newOratorio(), BEAT * 3, { x: 100, y: 60, down: true, presses: 2 }, 200);
    expect(show.taps).toBe(1);
    expect(show.verdict).toMatchObject({ x: 50, y: 30 });
    const later = advance(show, BEAT * 3 + 100, { x: 1, y: 1, down: false, presses: 0 }, 200);
    expect(later).toEqual({ ...show, last: BEAT * 3 + 100 });
    expect(advance(later, BEAT * 4, undefined, 200).taps).toBe(1);
  });

  it('starts over when time runs backwards', () => {
    const show = advance(newOratorio(), 5000, { x: 1, y: 1, down: true, presses: 1 }, 200);
    expect(advance(show, 10, undefined, 200)).toEqual({ ...newOratorio(), last: 10 });
  });
});
