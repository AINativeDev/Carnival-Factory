import { describe, expect, it } from 'vitest';
import { chance, fishFor } from './catch';
import {
  advance,
  BITE_CHANCE,
  BITE_WINDOW,
  biting,
  castLine,
  type Game,
  newGame,
  QUIET,
  TAP_FADE,
} from './game';
import { BARRELS, barrelAt, CHAIRS, chairAt } from './layout';

const SIZE = 200;
/** The pointer over (x, y) in the drawing's 100 units, pressed `presses` times. */
const at = (x: number, y: number, presses = 1) => ({
  x: (x * SIZE) / 100,
  y: (y * SIZE) / 100,
  down: presses > 0,
  presses,
});
const barrel = (n: number) => at(BARRELS.at(n)?.x ?? 0, (BARRELS.at(n)?.y ?? 0) - 5);
const chair = (n: number) => at(CHAIRS.at(n)?.x ?? 0, (CHAIRS.at(n)?.y ?? 0) - 3);
const rod = (presses = 1) => at(50, 30, presses);

/** A visitor with a Brandy stout, sat in the second chair, at time 1000. */
function seated(): Game {
  const picked = advance(newGame(0), 500, barrel(1), SIZE);
  return advance(picked, 1000, chair(1), SIZE);
}

/** The first time from `from` on, a millisecond apart, when a jig as the visit's `jigs`th gets a bite or not. */
function jigTime(from: number, jigs: number, bites: boolean) {
  let time = from;
  while ((castLine(jigs, time).bite !== undefined) !== bites) time += 1;
  return time;
}

describe('finding things to tap', () => {
  it('finds the barrel and the chair under a tap, and nothing on open snow', () => {
    expect(
      BARRELS.map((_, n) =>
        barrelAt({ x: (barrel(n).x * 100) / SIZE, y: (barrel(n).y * 100) / SIZE }),
      ),
    ).toEqual([0, 1, 2]);
    expect(CHAIRS.map((c) => chairAt({ x: c.x, y: c.y - 3 }))).toEqual([0, 1, 2, 3]);
    expect(barrelAt({ x: 50, y: 30 })).toBeUndefined();
    expect(chairAt({ x: 50, y: 30 })).toBeUndefined();
  });
});

describe('a jig of the line', () => {
  it('gets a bite on some jigs, a little after it, and never on others', () => {
    const lines = Array.from({ length: 400 }, (_, n) => castLine(n, n * 37));
    const bites = lines.filter((line) => line.bite !== undefined);
    expect(bites.length / lines.length).toBeGreaterThan(BITE_CHANCE - 0.12);
    expect(bites.length / lines.length).toBeLessThan(BITE_CHANCE + 0.12);
    for (const line of bites) {
      expect((line.bite ?? 0) - line.jig).toBeGreaterThanOrEqual(600);
      expect((line.bite ?? 0) - line.jig).toBeLessThanOrEqual(2200);
    }
    expect(castLine(3, 1234)).toEqual(castLine(3, 1234));
    expect(chance(castLine(3, 1234).seed)).toBe(chance(3 * 7919 + 1234));
  });

  it('is biting only from its bite until the window closes', () => {
    const line = { jig: 0, seed: 1, bite: 1000 };
    expect(biting(line, 999)).toBe(false);
    expect(biting(line, 1000)).toBe(true);
    expect(biting(line, 1000 + BITE_WINDOW)).toBe(true);
    expect(biting(line, 1001 + BITE_WINDOW)).toBe(false);
    expect(biting({ jig: 0, seed: 1 }, 1000)).toBe(false);
    expect(biting(undefined, 1000)).toBe(false);
  });
});

describe('Barrel Brews and Fishing', () => {
  it('starts with no stout, no seat and nothing caught', () => {
    expect(newGame(5)).toEqual({ last: 5, jigs: 0, caught: 0, taps: [] });
  });

  it('pours the stout of the barrel tapped, and seats the visitor in the chair tapped', () => {
    const picked = advance(newGame(0), 500, barrel(2), SIZE);
    expect(picked.stout).toBe(2);
    expect(picked.poured).toBe(500);
    expect(picked.chair).toBeUndefined();
    const sat = advance(picked, 1000, chair(3), SIZE);
    expect(sat.chair).toBe(3);
    expect(advance(sat, 1500, barrel(0), SIZE).stout).toBe(0);
    expect(advance(sat, 1500, chair(0), SIZE).chair).toBe(0);
  });

  it('asks for a stout first when a chair is tapped without one', () => {
    const game = advance(newGame(0), 500, chair(0), SIZE);
    expect(game.chair).toBeUndefined();
    expect(game.outcome).toEqual({ kind: 'nudge', at: 500 });
  });

  it('drops the nudge once a stout is picked, but keeps a catch on show', () => {
    const nudged = advance(newGame(0), 500, chair(0), SIZE);
    expect(advance(nudged, 800, barrel(1), SIZE).outcome).toBeUndefined();
    const fish = fishFor(0, 0);
    const landed: Game = { ...nudged, outcome: { kind: 'caught', fish, at: 600 } };
    expect(advance(landed, 800, barrel(1), SIZE).outcome).toEqual(landed.outcome);
  });

  it('jigs the line on a tap once seated, on the rod or the visitor’s own chair', () => {
    const game = seated();
    const jigged = advance(game, 2000, rod(), SIZE);
    expect(jigged.line).toEqual(castLine(0, 2000));
    expect(jigged.jigs).toBe(1);
    expect(advance(game, 2000, chair(1), SIZE).line).toEqual(castLine(0, 2000));
    expect(advance(newGame(0), 2000, rod(), SIZE).line).toBeUndefined();
  });

  it('lands the fish when the visitor taps while it bites, and counts it', () => {
    const when = jigTime(2000, 0, true);
    const line = castLine(0, when);
    const jigged = advance(seated(), when, rod(), SIZE);
    const bite = line.bite ?? 0;
    const landed = advance(jigged, bite + 100, rod(), SIZE);
    expect(landed.caught).toBe(1);
    expect(landed.line).toBeUndefined();
    expect(landed.outcome?.kind).toBe('caught');
    expect(landed.outcome?.at).toBe(bite + 100);
    expect(landed.best).toEqual(landed.outcome?.kind === 'caught' && landed.outcome.fish);
  });

  it('lets the fish get away when nobody taps in time, judged when the window closed', () => {
    const when = jigTime(2000, 0, true);
    const bite = castLine(0, when).bite ?? 0;
    const jigged = advance(seated(), when, rod(), SIZE);
    // One late frame both closes the window and carries a tap: the tap jigs again.
    const late = advance(jigged, bite + BITE_WINDOW + 500, rod(), SIZE);
    expect(late.caught).toBe(0);
    expect(late.outcome).toEqual({ kind: 'escaped', at: bite + BITE_WINDOW });
    expect(late.line?.jig).toBe(bite + BITE_WINDOW + 500);
  });

  it('goes quiet when nothing bites a jig', () => {
    const when = jigTime(2000, 0, false);
    const jigged = advance(seated(), when, rod(), SIZE);
    expect(jigged.line?.bite).toBeUndefined();
    expect(advance(jigged, when + QUIET - 1, undefined, SIZE).line).toBeDefined();
    const quiet = advance(jigged, when + QUIET, undefined, SIZE);
    expect(quiet.line).toBeUndefined();
    expect(quiet.outcome).toEqual({ kind: 'quiet', at: when + QUIET });
  });

  it('keeps the biggest fish of the visit as its best', () => {
    let game = seated();
    let time = 2000;
    for (let n = 0; n < 6; n++) {
      time = jigTime(time + 5000, game.jigs, true);
      game = advance(game, time, rod(), SIZE);
      game = advance(game, game.line?.bite ?? 0, rod(), SIZE);
    }
    expect(game.caught).toBe(6);
    expect(game.best?.inches).toBeGreaterThan(0);
  });

  it('counts every press in a frame, and remembers where the last few landed', () => {
    const game = advance(seated(), 2000, rod(3), SIZE);
    expect(game.jigs).toBe(3);
    expect(game.taps).toHaveLength(3);
    expect(advance(game, 2000 + TAP_FADE + 1, undefined, SIZE).taps).toHaveLength(0);
    const many = advance(seated(), 2000, rod(9), SIZE);
    expect(many.taps).toHaveLength(5);
  });

  it('follows the pointer, and forgets it when it leaves', () => {
    const looking = advance(newGame(0), 10, at(40, 60, 0), SIZE);
    expect(looking.look).toEqual({ x: 40, y: 60 });
    expect(advance(looking, 20, undefined, SIZE).look).toBeUndefined();
  });

  it('starts afresh when time runs backwards', () => {
    expect(advance(seated(), 10, undefined, SIZE)).toEqual(newGame(10));
  });
});
