import { describe, expect, it } from 'vitest';
import {
  advance,
  BAND,
  episodeLoudness,
  feeling,
  heard,
  newGame,
  ROUND,
  STEP,
  type Game,
} from './game';
import { FRAME, hold, play, SIZE, tap } from './test-frames';

/** A game the visitor has just started with a tap on the screen. */
function started(): Game {
  return advance(newGame(0), FRAME, tap(SIZE / 2), SIZE);
}

describe('the episode', () => {
  it('swells and whispers, but always stays between silence and full blast', () => {
    const levels = Array.from({ length: 400 }, (_, i) => episodeLoudness(1, i / 10));
    expect(Math.min(...levels)).toBeGreaterThan(0.1);
    expect(Math.max(...levels)).toBeLessThan(0.9);
    expect(Math.max(...levels) - Math.min(...levels)).toBeGreaterThan(0.4);
  });

  it('plays a different mix for each round', () => {
    expect(episodeLoudness(1, 5)).not.toBeCloseTo(episodeLoudness(2, 5), 3);
  });
});

describe('what the audience hears', () => {
  it('is the episode turned up or down by the volume, kept between 0 and 1', () => {
    expect(heard(0.5, 0.5)).toBe(0.5);
    expect(heard(0.7, 0.3)).toBeCloseTo(0.5);
    expect(heard(0.9, 1)).toBe(1);
    expect(heard(0.1, 0)).toBe(0);
  });

  it('is just right near the middle, too quiet below it and too loud above it', () => {
    expect(feeling(0.5)).toBe('right');
    expect(feeling(0.5 + BAND - 0.01)).toBe('right');
    expect(feeling(0.5 - BAND - 0.01)).toBe('quiet');
    expect(feeling(0.5 + BAND + 0.01)).toBe('loud');
  });
});

describe('a visit', () => {
  it('starts as a demo that turns its own volume and scores nothing', () => {
    const demo = play(newGame(0), 10_000);
    expect(demo.phase).toBe('demo');
    expect(demo.score).toBe(0);
    expect(demo.volume).not.toBe(0.5);
  });

  it('starts a round on the first tap, without turning the volume', () => {
    const game = started();
    expect(game.phase).toBe('playing');
    expect(game.volume).toBe(0.5);
    expect(game.taps).toHaveLength(1);
  });

  it('starts a round on Enter or Space too', () => {
    expect(advance(newGame(0), FRAME, hold(SIZE / 2), SIZE, ['space']).phase).toBe('playing');
    expect(advance(newGame(0), FRAME, undefined, SIZE, ['enter']).phase).toBe('playing');
  });

  it('turns the volume down for a tap on the left and up for one on the right', () => {
    const game = started();
    const down = advance(game, game.last + FRAME, tap(10), SIZE);
    expect(down.volume).toBeCloseTo(0.5 - STEP);
    const up = advance(game, game.last + FRAME, { ...tap(SIZE - 10), presses: 2 }, SIZE);
    expect(up.volume).toBeCloseTo(0.5 + 2 * STEP);
  });

  it('turns the volume with the arrow keys, never past the knob’s ends', () => {
    const game = started();
    const louder = advance(game, game.last + FRAME, undefined, SIZE, ['up', 'right']);
    expect(louder.volume).toBeCloseTo(0.5 + 2 * STEP);
    const quiet = advance(game, game.last + FRAME, undefined, SIZE, Array(9).fill('down'));
    expect(quiet.volume).toBe(0);
  });

  it('scores while the audience hears it just right, and keeps the best', () => {
    let game = started();
    // Ride the knob as a perfect projectionist would.
    for (let t = game.last + FRAME; t < 5_000; t += FRAME) {
      game = advance(
        { ...game, volume: 1 - episodeLoudness(game.seed, (t - game.start) / 1000) },
        t,
        hold(50),
        SIZE,
      );
    }
    expect(game.score).toBeGreaterThan(40);
    expect(game.best).toBe(game.score);
    expect(game.patience).toBe(1);
  });

  it('loses the audience when it stays far too loud, and ends the round', () => {
    let game = { ...started(), volume: 1 };
    game = play(game, 15_000, hold(50));
    expect(game.phase).toBe('ended');
    expect(game.walkedOut).toBe(true);
  });

  it('ends with the credits once the episode is over', () => {
    let game = started();
    for (let t = game.last + FRAME; t <= ROUND + 100; t += FRAME) {
      game = advance(
        { ...game, volume: 1 - episodeLoudness(game.seed, (t - game.start) / 1000) },
        t,
        hold(50),
        SIZE,
      );
    }
    expect(game.phase).toBe('ended');
    expect(game.walkedOut).toBe(false);
  });

  it('plays again on a tap after the end, with a new mix and the best kept', () => {
    const ended: Game = { ...started(), phase: 'ended', endedAt: 1_000, score: 120, best: 120 };
    expect(advance(ended, 1_200, tap(50), SIZE).phase).toBe('ended');
    const again = advance(ended, 2_000, tap(50), SIZE);
    expect(again.phase).toBe('playing');
    expect(again.score).toBe(0);
    expect(again.best).toBe(120);
    expect(again.seed).not.toBe(ended.seed);
  });

  it('pauses over a long gap between frames instead of skipping ahead', () => {
    const game = started();
    const later = advance(game, game.last + 10_000, hold(50), SIZE);
    expect(later.phase).toBe('playing');
    expect(later.start).toBeGreaterThan(game.start);
  });

  it('starts over when time runs backwards', () => {
    const game = advance(started(), 0, undefined, SIZE);
    expect(game.phase).toBe('demo');
  });

  it('remembers only the last few taps, for their bursts of popcorn', () => {
    let game = started();
    for (let i = 0; i < 10; i++) game = advance(game, game.last + FRAME, tap(SIZE - 10), SIZE);
    expect(game.taps.length).toBeLessThanOrEqual(6);
    expect(advance(game, game.last + 3_000, undefined, SIZE).taps).toHaveLength(0);
  });
});
