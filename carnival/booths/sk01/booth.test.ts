import { describe, expect, it } from 'vitest';
import {
  advance,
  CUPS,
  fillTime,
  judge,
  levelOf,
  newGame,
  OVER_REST,
  pointsFor,
  SERVE,
  TARGET,
  WAIT,
  type Game,
} from './pour';

/** A tap at the middle of the square, `presses` times since the last frame. */
const tap = (presses = 1) => ({ x: 50, y: 50, down: true, presses });

/** When the current cup's level reaches `level`, on its own pour. */
const whenLevel = (game: Game, level: number) => game.pourStart + WAIT + fillTime(game.cup) * level;

/** A round started by a tap at `time`. */
const started = (time = 1_000) => advance(newGame(0), time, tap());

describe('judging a pour', () => {
  it('scores by how close the cocoa stopped to the gold line', () => {
    expect(judge(TARGET)).toBe('perfect');
    expect(judge(TARGET + 0.03)).toBe('perfect');
    expect(judge(TARGET - 0.06)).toBe('great');
    expect(judge(TARGET + 0.12)).toBe('good');
    expect(judge(TARGET - 0.3)).toBe('short');
    expect(judge(TARGET + 0.2)).toBe('over');
    expect(judge(1)).toBe('spill');
    expect(pointsFor('perfect')).toBe(3);
    expect(pointsFor('great')).toBe(2);
    expect(pointsFor('good')).toBe(1);
    expect(pointsFor('short') + pointsFor('over') + pointsFor('spill')).toBe(0);
  });

  it('pours each cup a little faster than the last', () => {
    for (let cup = 1; cup < CUPS; cup++) expect(fillTime(cup)).toBeLessThan(fillTime(cup - 1));
  });

  it('fills from empty to the brim over the cup’s fill time, after a short wait', () => {
    const game = started();
    expect(levelOf(game, game.pourStart + WAIT / 2)).toBe(0);
    expect(levelOf(game, whenLevel(game, 0.5))).toBeCloseTo(0.5);
    expect(levelOf(game, whenLevel(game, 3))).toBe(1);
  });
});

describe('at rest', () => {
  it('pours by itself, stopping near the line, and never scores', () => {
    let game = newGame(0);
    expect(game.mode).toBe('rest');
    for (let time = 0; time < 30_000; time += 100) game = advance(game, time, undefined);
    expect(game.mode).toBe('rest');
    expect(game.cup).toBeGreaterThan(3);
    expect(game.score).toBe(0);
    expect(game.best).toBe(0);
    expect(game.served.every((verdict) => verdict !== 'spill')).toBe(true);
  });

  it('starts a round on the first tap', () => {
    const game = started(5_000);
    expect(game.mode).toBe('play');
    expect(game.cup).toBe(0);
    expect(game.pourStart).toBe(5_000);
    expect(game.served).toEqual([]);
    expect(game.tap).toEqual({ x: 50, y: 50, at: 5_000 });
  });

  it('starts again when time runs backwards', () => {
    const game = advance(started(5_000), 10, undefined);
    expect(game.mode).toBe('rest');
    expect(game.last).toBe(10);
  });
});

describe('a round', () => {
  it('stops the pour where the tap lands it, and scores the cup', () => {
    const game = started();
    const stop = whenLevel(game, TARGET);
    const next = advance(advance(game, stop - 50, undefined), stop, tap());
    expect(next.stoppedAt).toBe(stop);
    expect(next.level).toBeCloseTo(TARGET);
    expect(next.verdict).toBe('perfect');
    expect(next.score).toBe(pointsFor('perfect'));
    expect(next.best).toBe(pointsFor('perfect'));
  });

  it('ignores taps before the cocoa runs and while a cup is being served', () => {
    const game = started();
    const early = advance(game, game.pourStart + WAIT / 2, tap());
    expect(early.stoppedAt).toBeNull();
    const stop = whenLevel(game, 0.5);
    const stopped = advance(early, stop, tap());
    expect(stopped.verdict).toBe('short');
    const again = advance(stopped, stop + 100, tap(3));
    expect(again.stoppedAt).toBe(stop);
    expect(again.score).toBe(0);
  });

  it('spills a cup left to pour, at the moment it reached the brim, even in a late frame', () => {
    const game = started();
    const brim = whenLevel(game, 1);
    const late = advance(game, brim + 500, tap());
    expect(late.verdict).toBe('spill');
    expect(late.stoppedAt).toBe(brim);
    expect(late.score).toBe(0);
  });

  it('brings the next cup once the last is served, and ends after the last cup', () => {
    let game = started();
    for (let cup = 0; cup < CUPS; cup++) {
      expect(game.cup).toBe(cup);
      const stop = whenLevel(game, TARGET);
      game = advance(game, stop, tap());
      expect(game.served).toHaveLength(cup + 1);
      game = advance(game, stop + SERVE, undefined);
    }
    expect(game.mode).toBe('over');
    expect(game.score).toBe(CUPS * pointsFor('perfect'));
    expect(game.best).toBe(CUPS * pointsFor('perfect'));
  });

  it('catches up a whole round in one late frame', () => {
    const game = advance(started(), 30_000, undefined);
    expect(game.mode).toBe('over');
    expect(game.served).toEqual(Array<string>(CUPS).fill('spill'));
  });

  it('keeps the visit’s best through a worse round, and plays again on a tap once over', () => {
    let game = advance(started(), 30_000, undefined);
    game = { ...game, best: 9, last: game.overAt };
    const soon = advance(game, game.overAt + 100, tap());
    expect(soon.mode).toBe('over');
    const again = advance(soon, game.overAt + 1_500, tap());
    expect(again.mode).toBe('play');
    expect(again.score).toBe(0);
    expect(again.best).toBe(9);
  });

  it('goes back to pouring by itself when nobody plays again', () => {
    const over = advance(started(), 30_000, undefined);
    const rest = advance(over, over.overAt + OVER_REST, undefined);
    expect(rest.mode).toBe('rest');
    expect(rest.score).toBe(0);
  });
});
