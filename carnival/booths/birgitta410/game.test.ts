import { describe, expect, it } from 'vitest';
import {
  advance,
  AGAIN,
  type Game,
  IDLE,
  litresOf,
  newGame,
  pourableAt,
  readyAt,
  stageOf,
  TAP_FADE,
} from './game';
import { APPROACH, swingPeriod } from './ladle';
import { GOAL, pourLength, ROUND } from './pour';

const SIZE = 200;
const tap = (presses = 1) => ({ x: SIZE / 2, y: SIZE / 2, down: true, presses });
const hover = { x: SIZE / 4, y: SIZE / 4, down: false, presses: 0 };

/** Plays out a round just started, pouring each sugarloaf at `when` into its swing. */
function playRound(started: Game, when: (loaf: number) => number) {
  let game = started;
  for (let loaf = 0; loaf < ROUND; loaf++) {
    const round = game.round;
    if (!round) throw new Error('no round');
    const at = pourableAt(round) + when(loaf);
    game = advance(game, at, tap(), SIZE);
  }
  return game;
}

describe('Ladle Pour', () => {
  it('pours on its own until someone taps, and the first tap starts a round', () => {
    const idle = advance(newGame(0), 100, hover, SIZE);
    expect(idle.round).toBeUndefined();
    expect(stageOf(idle, 100).playing).toBe(false);
    const started = advance(idle, 200, tap(), SIZE);
    expect(started.round).toEqual({ start: 200, pours: [] });
    expect(stageOf(started, 200).playing).toBe(true);
    expect(started.taps).toHaveLength(1);
    expect(started.look).toEqual({ x: 50, y: 50 });
  });

  it('judges a tap by where the swinging ladle is, a quarter swing in being right over the sugar', () => {
    const start = advance(newGame(0), 0, tap(), SIZE);
    const good = advance(start, APPROACH + swingPeriod(0) / 4, tap(), SIZE);
    expect(good.round?.pours[0]?.quality).toBe('good');
    const miss = advance(start, APPROACH + swingPeriod(0) / 2, tap(), SIZE);
    expect(miss.round?.pours[0]?.quality).toBe('miss');
  });

  it('pours only once the ladle is over the kettle, where the tap is judged as it is seen', () => {
    const start = advance(newGame(0), 0, tap(), SIZE);
    const coming = stageOf(start, 250);
    expect(coming.ready).toBe(false);
    expect(coming.ladle.offset).toBe(1);
    expect(advance(start, 250, tap(), SIZE).round?.pours).toEqual([]);
    expect(advance(start, APPROACH - 1, tap(), SIZE).round?.pours).toEqual([]);
    const at = APPROACH + swingPeriod(0) / 8;
    const seen = stageOf(start, at);
    expect(seen.ready).toBe(true);
    expect(seen.ladle.over).toBe(1);
    const poured = advance(start, at, tap(), SIZE).round?.pours[0];
    expect(poured?.offset).toBeCloseTo(seen.ladle.offset);
    expect(poured?.offset).toBeCloseTo(Math.SQRT1_2);
    expect(advance(start, APPROACH, tap(), SIZE).round?.pours[0]?.offset).toBe(1);
  });

  it('pours once per sugarloaf, ignoring taps while it burns, however many come in a frame', () => {
    const start = advance(newGame(0), 0, tap(), SIZE);
    const poured = advance(start, APPROACH + swingPeriod(0) / 4, tap(3), SIZE);
    expect(poured.round?.pours).toHaveLength(1);
    const during = advance(poured, APPROACH + swingPeriod(0) / 4 + 1_000, tap(), SIZE);
    expect(during.round?.pours).toHaveLength(1);
  });

  it('counts the drips into litres, ends after five sugarloaves and keeps the best', () => {
    const perfect = playRound(advance(newGame(0), 0, tap(), SIZE), (loaf) => swingPeriod(loaf) / 4);
    const round = perfect.round;
    if (!round) throw new Error('no round');
    expect(round.pours.map((p) => p.quality)).toEqual(Array(ROUND).fill('good'));
    const done = readyAt(round);
    const over = advance(perfect, done + 1, hover, SIZE);
    expect(over.round?.ended).toBe(done);
    expect(litresOf(round, done)).toBe(GOAL);
    expect(over.best).toBe(GOAL);
    expect(stageOf(over, done + 1).litres).toBe(GOAL);

    // A tap straight after the end waits; one a moment later plays again, keeping the best.
    expect(advance(over, done + 10, tap(), SIZE).round?.ended).toBe(done);
    const again = advance(over, done + AGAIN + 10, tap(), SIZE);
    expect(again.round?.pours).toEqual([]);
    expect(again.best).toBe(GOAL);
    const worse = playRound(again, (loaf) => swingPeriod(loaf) / 2);
    const end = advance(worse, worse.last + pourLength('miss') + 1, hover, SIZE);
    expect(end.round?.ended).toBeDefined();
    expect(end.best).toBe(GOAL);
  });

  it('swings the ladle in from the barrel at each new sugarloaf', () => {
    const start = advance(newGame(0), 0, tap(), SIZE);
    expect(stageOf(start, APPROACH / 2).ladle.over).toBeCloseTo(0.5);
    const poured = advance(start, APPROACH + swingPeriod(0) / 4, tap(), SIZE);
    const stage = stageOf(poured, APPROACH + swingPeriod(0) / 4 + 100);
    expect(stage.pour?.quality).toBe('good');
    expect(stage.poured).toBe(1);
  });

  it('goes back to pouring on its own when nobody has been there a while', () => {
    const start = advance(newGame(0), 0, tap(), SIZE);
    expect(advance(start, IDLE - 1, undefined, SIZE).round).toBeDefined();
    expect(advance(start, IDLE + 1, undefined, SIZE).round).toBeUndefined();
  });

  it('keeps the best of a finished round when a late frame also finds it abandoned', () => {
    const perfect = playRound(advance(newGame(0), 0, tap(), SIZE), (loaf) => swingPeriod(loaf) / 4);
    const late = advance(perfect, perfect.seen + IDLE + 1, undefined, SIZE);
    expect(late.round).toBeUndefined();
    expect(late.best).toBe(GOAL);
  });

  it('lets tap sparkles fade, and starts afresh when time runs backwards', () => {
    const tapped = advance(newGame(0), 100, tap(), SIZE);
    expect(advance(tapped, 100 + TAP_FADE + 1, hover, SIZE).taps).toEqual([]);
    expect(advance(tapped, 50, undefined, SIZE)).toEqual(newGame(50));
  });
});
