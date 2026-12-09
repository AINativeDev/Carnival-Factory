import { describe, expect, it } from 'vitest';
import { aimOf } from './booth';
import { bulbBrightness, SIGN } from './gallery';
import { advance, newGame, type Game, ROUND } from './game';
import { hintFor, restingAim, secondsLeft } from './hud';
import { gunAngle, moodOf, muzzle } from './shooter';
import { RESET, targetsAt } from './targets';
import { FRAME, hold, SIZE, tap } from './test-frames';
import { uprightness } from './tins';

const playing = (): Game => advance(newGame(0), FRAME, tap(50, 96), SIZE);

describe('the sign', () => {
  it('names the gallery and chases its bulbs gently, never dark and never past full', () => {
    expect(SIGN).toBe('SHOOTING GALLERY');
    const bulbs = Array.from({ length: 300 }, (_, i) => bulbBrightness(i % 22, i * 37));
    expect(Math.min(...bulbs)).toBeGreaterThanOrEqual(0.6);
    expect(Math.max(...bulbs)).toBeLessThanOrEqual(1);
  });
});

describe('the hint and the timer', () => {
  it('say what to do, how the streak is going and when time is up', () => {
    expect(hintFor(newGame(0), 0)).toContain('Tap the targets');
    expect(hintFor(playing(), 10)).toBe('Pop the tin targets!');
    expect(hintFor({ ...playing(), combo: 3 }, 10)).toContain('Double');
    expect(hintFor({ ...playing(), combo: 7 }, 10)).toContain('Triple');
    const ended: Game = { ...playing(), phase: 'ended', endedAt: 1000 };
    expect(hintFor(ended, 1100)).toBe("Time's up!");
    expect(hintFor(ended, 5000)).toBe('Tap to play again');
  });

  it('count a round down from 30 to 0', () => {
    expect(secondsLeft(newGame(0), 0)).toBe(ROUND / 1000);
    expect(secondsLeft(playing(), 10_500)).toBe(20);
    expect(secondsLeft({ ...playing(), phase: 'ended' }, 99_000)).toBe(0);
  });
});

describe('the sights', () => {
  it('follow the pointer, then the arrows, and drift on their own at rest', () => {
    const game = newGame(0);
    const hovered = advance(game, FRAME, hold(30, 40), SIZE);
    expect(aimOf(hovered, FRAME, true)).toEqual({ x: 30, y: 40 });
    expect(aimOf(game, 0, true)).toEqual(game.aim);
    expect(aimOf(game, 2000, false)).toEqual(restingAim(2000));
    expect(aimOf(game, 0, false)).not.toEqual(aimOf(game, 900, false));
    expect(aimOf({ ...game, aim: { x: 20, y: 30 } }, 0, false)).toEqual({ x: 20, y: 30 });
    expect(aimOf(playing(), 0, false)).toEqual({ x: 50, y: 72 });
  });
});

describe('the cork gun', () => {
  it('turns towards the sights, but never down into the counter', () => {
    expect(gunAngle({ x: 50, y: 20 })).toBeCloseTo(-Math.PI / 2);
    expect(gunAngle({ x: 100, y: 80 })).toBe(-0.35);
    expect(gunAngle({ x: 0, y: 80 })).toBe(-Math.PI + 0.35);
    expect(muzzle(-Math.PI / 2).y).toBeLessThan(79);
  });
});

describe('the elf', () => {
  it('cheers a fresh hit, shows the prize at the end and calls people over otherwise', () => {
    const hit = { x: 0, y: 0, at: 1000, points: 20, times: 1 };
    expect(moodOf([hit], false, 1200)).toBe('cheer');
    expect(moodOf([hit], false, 2000)).toBe('call');
    expect(moodOf([{ ...hit, points: 0 }], false, 1200)).toBe('call');
    expect(moodOf([], true, 0)).toBe('prize');
  });
});

describe('a knocked target', () => {
  it('tips flat, lies there, and stands back up', () => {
    const duck = targetsAt(1).find((t) => t.kind === 'duck');
    if (!duck) throw new Error('no duck');
    const knocks = [{ lane: duck.lane, slot: duck.slot, at: 1000 }];
    expect(uprightness([], duck, 1000)).toBe(1);
    expect(uprightness(knocks, duck, 1000)).toBe(1);
    expect(uprightness(knocks, duck, 1100)).toBeLessThan(1);
    expect(uprightness(knocks, duck, 2000)).toBeCloseTo(0.12);
    expect(uprightness(knocks, duck, 1000 + RESET - 100)).toBeGreaterThan(0.12);
    expect(uprightness(knocks, duck, 1000 + RESET)).toBe(1);
    expect(uprightness(knocks, duck, 900)).toBe(1);
  });
});
