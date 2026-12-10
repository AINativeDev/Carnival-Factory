import { describe, expect, it } from 'vitest';
import { advance, AGAIN, type Game, newGame, TAP_FADE } from './game';
import { KINDS, LENGTH } from './surprises';

const SIZE = 200;

/** The game one frame on at `time`, with the pointer at (x, y) in the drawing's units, tapped `presses` times. */
function step(game: Game, time: number, presses = 0, x = 50, y = 50): Game {
  return advance(
    game,
    time,
    { x: (x * SIZE) / 100, y: (y * SIZE) / 100, down: false, presses },
    SIZE,
  );
}

describe('the surprise hunt', () => {
  it('starts with nothing found and nothing playing', () => {
    const game = newGame(0);
    expect(game.found).toEqual([]);
    expect(game.surprises).toEqual([]);
    expect(game.best).toBeUndefined();
  });

  it('plays a surprise for every tap, counts it, and remembers where it landed', () => {
    const game = step(newGame(0), 1_000, 1, 30, 40);
    expect(game.surprises).toHaveLength(1);
    expect(game.tries).toBe(1);
    expect(game.found).toHaveLength(1);
    expect(game.taps).toEqual([{ x: 30, y: 40, at: 1_000 }]);
    expect(game.look).toEqual({ x: 30, y: 40 });
  });

  it('counts every tap a late frame carries', () => {
    expect(step(newGame(0), 1_000, 3).tries).toBe(3);
  });

  it('lets a surprise and a tap ring end on their own', () => {
    const tapped = step(newGame(0), 1_000, 1);
    const later = step(tapped, 1_000 + Math.max(...Object.values(LENGTH)) + TAP_FADE + 1);
    expect(later.surprises).toEqual([]);
    expect(later.taps).toEqual([]);
  });

  it('forgets the pointer once it leaves', () => {
    const tapped = step(newGame(0), 1_000, 1);
    expect(advance(tapped, 1_100, undefined, SIZE).look).toBeUndefined();
  });

  it('finishes the hunt when all five are found, and keeps the fewest taps it took', () => {
    let game = newGame(0);
    let time = 1_000;
    while (game.found.length < KINDS.length) game = step(game, (time += 211), 1);
    expect(game.done).toBe(time);
    expect(game.best).toBe(game.tries);
    const best = game.best;
    // A tap right at the end still celebrates; the next one, a moment on, starts a new hunt.
    expect(step(game, time + 10, 1).done).toBe(time);
    const again = step(game, time + AGAIN + 1, 1);
    expect(again.done).toBeUndefined();
    expect(again.tries).toBe(1);
    expect(again.found).toHaveLength(1);
    expect(again.best).toBe(best);
  });

  it('starts over when time runs backwards, as when the page is reloaded', () => {
    const game = step(newGame(0), 5_000, 1);
    expect(step(game, 10).tries).toBe(0);
  });
});
