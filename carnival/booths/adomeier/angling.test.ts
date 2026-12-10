import { describe, expect, it } from 'vitest';
import { fishFor } from './catch';
import { type Game, newGame, SHOW } from './game';
import { JIG, landed, POUR, pourOf, reeledIn, rodPose } from './angling';

const sat: Game = { ...newGame(0), stout: 1, poured: 0, chair: 2 };

describe('the visitor’s rod and line', () => {
  it('rests with the bobber afloat when nothing is happening', () => {
    expect(rodPose(sat, 100)).toEqual({ lift: 0, dip: 0 });
  });

  it('lifts on a jig and settles again', () => {
    const line = { jig: 1000, seed: 3 };
    expect(rodPose({ ...sat, line }, 1000 + JIG / 2).lift).toBeCloseTo(2.4);
    expect(rodPose({ ...sat, line }, 1000 + JIG + 1)).toEqual({ lift: 0, dip: 0 });
  });

  it('bends down and pulls the bobber under while a fish bites', () => {
    const pose = rodPose({ ...sat, line: { jig: 0, seed: 3, bite: 500 } }, 600);
    expect(pose.dip).toBe(1);
    expect(pose.lift).toBeLessThan(0);
  });

  it('holds a landed fish up on the line for a while', () => {
    const fish = fishFor(0.5, 0.5);
    const game: Game = { ...sat, outcome: { kind: 'caught', fish, at: 1000 } };
    expect(landed(game, 1500)).toEqual({ fish, age: 500 });
    expect(rodPose(game, 1500)).toEqual({ lift: 4, dip: 0 });
    expect(landed(game, 1000 + SHOW + 1)).toBeUndefined();
    expect(landed({ ...game, outcome: { kind: 'quiet', at: 1000 } }, 1500)).toBeUndefined();
  });

  it('has the line out of the water only while a landed fish is on show', () => {
    const fish = fishFor(0.5, 0.5);
    const game: Game = { ...sat, outcome: { kind: 'caught', fish, at: 1000 } };
    expect(reeledIn(game, 1500)).toBe(true);
    expect(reeledIn({ ...game, line: { jig: 1400, seed: 3 } }, 1500)).toBe(false);
    expect(reeledIn(game, 1000 + SHOW + 1)).toBe(false);
    expect(reeledIn(sat, 1500)).toBe(false);
  });

  it('fills the stout glass over a moment after it is poured', () => {
    expect(pourOf(newGame(0), 100)).toBeUndefined();
    expect(pourOf({ ...sat, poured: 1000 }, 1000)).toBe(0);
    expect(pourOf({ ...sat, poured: 1000 }, 1000 + POUR / 2)).toBeCloseTo(0.5);
    expect(pourOf({ ...sat, poured: 1000 }, 1000 + POUR * 3)).toBe(1);
  });
});
