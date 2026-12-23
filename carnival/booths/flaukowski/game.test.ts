import { describe, expect, it } from 'vitest';
import { ARTIFACTS } from './artifacts';
import {
  advance,
  BURST_FOR,
  choose,
  COMPLETE_HOLD,
  DEMO_EVERY,
  materialized,
  MATERIALIZE,
  newGame,
  REVEAL_FOR,
  scatter,
  showing,
} from './game';

const tap = (presses = 1) => ({ x: 50, y: 50, down: true, presses });
const still = { x: 80, y: 20, down: false, presses: 0 };

describe('choosing an artifact', () => {
  it('scatters seeds evenly between 0 and 1', () => {
    for (let n = 0; n < 200; n++) {
      expect(scatter(n)).toBeGreaterThanOrEqual(0);
      expect(scatter(n)).toBeLessThan(1);
    }
    expect(scatter(3)).not.toBe(scatter(4));
  });

  it('only ever picks an artifact not yet in the collection', () => {
    const found = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
    for (let seed = 0; seed < 30; seed++) expect(choose(found, seed)).toBe(11);
    for (let seed = 0; seed < 30; seed++) expect(choose([3], seed)).not.toBe(3);
  });

  it('picks different artifacts for different seeds', () => {
    const picks = new Set(Array.from({ length: 40 }, (_, seed) => choose([], seed)));
    expect(picks.size).toBeGreaterThan(5);
  });
});

describe('summoning artifacts', () => {
  it('starts with an empty collection and nothing summoned', () => {
    const game = newGame(1_000);
    expect(game.found).toEqual([]);
    expect(game.shown).toBeUndefined();
  });

  it('remembers where the pointer is, in the drawing’s 100 units', () => {
    const game = advance(newGame(0), 16, still, 400);
    expect(game.look).toEqual({ x: 20, y: 5 });
    expect(advance(game, 32, undefined, 400).look).toBeUndefined();
  });

  it('summons a new artifact with each tap, and bursts where it landed', () => {
    let game = advance(newGame(0), 100, tap(), 100);
    expect(game.found).toHaveLength(1);
    expect(game.shown?.at).toBe(100);
    expect(game.shown?.index).toBe(game.found[0]);
    expect(game.taps).toEqual([{ x: 50, y: 50, at: 100 }]);
    game = advance(game, 200, tap(2), 100);
    expect(game.found).toHaveLength(3);
    expect(new Set(game.found).size).toBe(3);
    expect(game.shown?.index).toBe(game.found[2]);
  });

  it('lets bursts fade, keeping only the fresh ones', () => {
    let game = advance(newGame(0), 100, tap(), 100);
    game = advance(game, 100 + BURST_FOR + 1, still, 100);
    expect(game.taps).toEqual([]);
  });

  it('completes the collection after every artifact, then starts again after a pause', () => {
    let game = newGame(0);
    for (let n = 1; n <= ARTIFACTS.length; n++) game = advance(game, n * 100, tap(), 100);
    const done = ARTIFACTS.length * 100;
    expect(game.completedAt).toBe(done);
    expect([...game.found].sort((a, b) => a - b)).toEqual(ARTIFACTS.map((_, n) => n));
    expect(advance(game, done + 100, tap(), 100).found).toHaveLength(ARTIFACTS.length);
    const again = advance(game, done + COMPLETE_HOLD + 1, tap(), 100);
    expect(again.found).toHaveLength(1);
    expect(again.completedAt).toBeUndefined();
    expect(again.journeys).toBe(2);
  });

  it('starts afresh if time runs backwards, as when the page reloads the square', () => {
    const game = advance(newGame(5_000), 5_100, tap(), 100);
    expect(advance(game, 10, undefined, 100)).toEqual(newGame(10));
  });
});

describe('what the crystal shows', () => {
  it('shows a summoned artifact until its card has had its time', () => {
    const game = advance(newGame(0), 100, tap(), 100);
    expect(showing(game, 200)).toEqual({ index: game.found[0], at: 100, demo: false });
    expect(showing(advance(game, 100 + REVEAL_FOR + 1, undefined, 100), 100 + REVEAL_FOR + 1)).toBe(
      undefined,
    );
  });

  it('shows the collection on its own before anyone has tapped', () => {
    const game = newGame(0);
    expect(showing(game, DEMO_EVERY * 2 + 5)).toEqual({ index: 2, at: DEMO_EVERY * 2, demo: true });
    expect(showing(game, DEMO_EVERY * 13)?.index).toBe(1);
  });

  it('materializes an artifact gently over its first moments', () => {
    expect(materialized(100, 50)).toBe(0);
    expect(materialized(100, 100 + MATERIALIZE / 2)).toBeCloseTo(0.5);
    expect(materialized(100, 100 + MATERIALIZE * 3)).toBe(1);
  });
});
