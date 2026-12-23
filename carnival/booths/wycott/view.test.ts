import { describe, expect, it } from 'vitest';
import { lookToward } from './children';
import { customerLift } from './customer';
import { newGame } from './game';
import { hintFor, seconds } from './hud';

describe('what the visitor sees', () => {
  it('says what to tap next', () => {
    const idle = newGame(0);
    expect(hintFor(idle)).toMatch(/Tap the mug in the bubble/);
    expect(hintFor({ ...idle, phase: 'playing' })).toMatch(/the mug the customer wants/);
    expect(hintFor({ ...idle, phase: 'playing', chosen: 2 })).toMatch(/flavour/);
  });

  it('shows a round’s time to a tenth of a second', () => {
    expect(seconds(4_001)).toBe('4.0 s');
    expect(seconds(12_345)).toBe('12.3 s');
  });

  it('turns the children’s eyes toward the pointer, and ahead with none', () => {
    const foot = { x: 50, y: 60 };
    expect(lookToward(foot, undefined)).toBe(0);
    expect(lookToward(foot, 0)).toBe(-1);
    expect(lookToward(foot, 100)).toBe(1);
    expect(lookToward(foot, 60)).toBeCloseTo(0.4);
  });

  it('makes a served customer jump for joy, then bob gently again', () => {
    expect(customerLift(1_350, 1_000)).toBeGreaterThan(4);
    expect(customerLift(5_000, 1_000)).toBeLessThanOrEqual(0.6);
    expect(customerLift(500, 1_000)).toBeLessThanOrEqual(0.6);
  });
});
