import { describe, expect, it } from 'vitest';
import { advance, aimAt, aimOverhead, KEY_STEP, newGame, OVER_HOLD, RUN_LINE } from './game';
import { ICICLE_LENGTH, icicleAt, ROCKS, rockOver, tipAt } from './icicles';
import {
  elfAt,
  type Game,
  HEARTS,
  landing,
  REGROW,
  ROCK_HITS,
  ROUND,
  SAFE,
  settle,
  SPEED,
  standing,
} from './round';

const SIZE = 400;

/** A pointer at a point in the drawing's 100 units, on a 400-pixel square. */
const at = (x: number, y: number, presses = 0) => ({
  x: (x * SIZE) / 100,
  y: (y * SIZE) / 100,
  down: presses > 0,
  presses,
});

/** A round that started at 0, with the elf standing at `elf`. */
function playing(elf = 50): Game {
  const g = advance(newGame(0), 0, at(50, 30, 1), SIZE);
  return { ...g, elf, goal: elf };
}

/** The first icicle of a round from 0 that falls where `fits` says. */
function firstWhere(fits: (x: number) => boolean) {
  for (let k = 0; k < 40; k++) {
    const icicle = icicleAt(k, 0);
    if (fits(icicle.x)) return icicle;
  }
  throw new Error('no such icicle');
}

/** A round with icicles before `k` already settled, so `k` falls next. */
const upTo = (g: Game, k: number): Game => ({ ...g, judged: k, last: icicleAt(k, 0).start });

describe('a visit to Icicle Invaders', () => {
  it('waits at rest until someone taps, and the first tap starts a round', () => {
    const rest = advance(newGame(0), 9_000, at(50, 30), SIZE);
    expect(rest.phase).toBe('rest');
    const g = advance(rest, 9_100, at(50, 30, 1), SIZE);
    expect(g).toMatchObject({ phase: 'playing', roundStart: 9_100, score: 0, hearts: HEARTS });
    expect(g.shots).toHaveLength(0);
  });

  it('starts again when time runs backwards', () => {
    expect(advance(playing(), -5, undefined, SIZE)).toEqual(newGame(-5));
  });

  it('shatters the icicle a tap lands on, for a point, and it never hurts the elf', () => {
    const icicle = firstWhere((x) => rockOver(x) === undefined);
    const g = upTo(playing(icicle.x), icicle.k);
    const now = icicle.drop + 200;
    const y = tipAt(icicle, now) - ICICLE_LENGTH / 2;
    expect(aimAt(g, now, icicle.x + 2, y)).toBe(icicle.k);
    const shot = advance(g, now, at(icicle.x + 2, y, 1), SIZE);
    expect(shot.score).toBe(1);
    expect(shot.shots.at(0)?.k).toBe(icicle.k);
    const later = settle(shot, icicle.drop + icicle.fall + 50);
    expect(later.hearts).toBe(HEARTS);
    expect(later.judged).toBe(icicle.k + 1);
  });

  it('throws a puff of snow when a tap misses', () => {
    const g = advance(playing(), 100, at(50, 30, 1), SIZE);
    expect(g.score).toBe(0);
    expect(g.bursts.at(-1)).toMatchObject({ kind: 'miss', x: 50, y: 30 });
  });

  it('costs a heart when an icicle lands on the elf, but only once while they recover', () => {
    const icicle = firstWhere((x) => rockOver(x) === undefined);
    const g = upTo(playing(icicle.x), icicle.k);
    const hit = settle(g, landing(icicle, g.rocks).at);
    expect(hit.hearts).toBe(HEARTS - 1);
    expect(hit.bursts.at(-1)?.kind).toBe('hit');
    const again = settle({ ...g, hitAt: landing(icicle, g.rocks).at - SAFE / 2 }, hit.last);
    expect(again.hearts).toBe(HEARTS);
    expect(again.bursts.at(-1)?.kind).toBe('floor');
  });

  it('shatters an icicle on the floor beside the elf, harmlessly', () => {
    const icicle = firstWhere((x) => rockOver(x) === undefined && Math.abs(x - 50) > 10);
    const g = settle(upTo(playing(50), icicle.k), landing(icicle, wholeRocksOf()).at);
    expect(g.hearts).toBe(HEARTS);
    expect(g.bursts.at(-1)?.kind).toBe('floor');
  });

  it('keeps the elf safe behind an ice rock, which cracks and at last shatters', () => {
    const icicle = firstWhere((x) => rockOver(x) !== undefined);
    const n = rockOver(icicle.x) ?? -1;
    let g = upTo(playing(icicle.x), icicle.k);
    g = { ...g, rocks: g.rocks.map((r, i) => (i === n ? { ...r, hits: ROCK_HITS - 1 } : r)) };
    const place = landing(icicle, g.rocks);
    expect(place.rock).toBe(n);
    g = settle(g, place.at);
    expect(g.hearts).toBe(HEARTS);
    expect(g.bursts.at(-1)?.kind).toBe('rock');
    const rock = g.rocks[n] ?? { hits: 0, brokeAt: 0 };
    expect(standing(rock, place.at)).toBe(false);
    expect(landing(icicle, g.rocks).rock).toBeUndefined();
    expect(standing(rock, place.at + REGROW)).toBe(true);
  });

  it('starts a grown-back rock on its first crack again', () => {
    const icicle = firstWhere((x) => rockOver(x) !== undefined);
    const n = rockOver(icicle.x) ?? -1;
    let g = upTo(playing(), icicle.k);
    g = {
      ...g,
      rocks: g.rocks.map((r, i) => (i === n ? { hits: ROCK_HITS, brokeAt: -REGROW } : r)),
    };
    g = settle(g, landing(icicle, g.rocks).at);
    expect(g.rocks[n]?.hits).toBe(1);
  });

  it('lands every icicle of a late frame at its own time', () => {
    const g = settle({ ...playing(-50), elf: 200, goal: 200 }, 12_000);
    const landed = Array.from({ length: g.judged }, (_, k) => icicleAt(k, 0));
    expect(landed.length).toBeGreaterThan(5);
    for (const icicle of landed)
      expect(landing(icicle, newGame(0).rocks).at).toBeLessThanOrEqual(12_000);
  });

  it('ends when its time runs out, keeps the best, and plays again after a moment', () => {
    const g = settle({ ...playing(), elf: 500, goal: 500, score: 4 }, ROUND + 100);
    expect(g).toMatchObject({ phase: 'over', endedAt: ROUND, best: 4 });
    const early = advance(g, ROUND + 200, at(50, 30, 1), SIZE);
    expect(early.phase).toBe('over');
    const again = advance(g, ROUND + OVER_HOLD, at(50, 30, 1), SIZE);
    expect(again).toMatchObject({ phase: 'playing', score: 0, best: 4, hearts: HEARTS });
  });

  it('ends early when the last heart goes', () => {
    const icicle = firstWhere((x) => rockOver(x) === undefined);
    const g = { ...upTo(playing(icicle.x), icicle.k), hearts: 1 };
    const out = settle(g, ROUND);
    expect(out.phase).toBe('over');
    expect(out.endedAt).toBe(landing(icicle, g.rocks).at);
  });
});

/** Ice rocks as a round finds them. */
const wholeRocksOf = () => newGame(0).rocks;

describe('moving the elf', () => {
  it('runs towards the pointer low in the cave, at their own pace', () => {
    const g = advance(playing(50), 1, at(80, RUN_LINE + 5), SIZE);
    expect(g.goal).toBe(80);
    expect(elfAt(g, 1_001)).toBe(80);
    expect(elfAt(g, 101)).toBeCloseTo(50 + SPEED / 10);
    expect(advance(g, 2, at(80, 20), SIZE).goal).toBe(80);
  });

  it('steps with the arrow keys, never through the walls', () => {
    const g = advance(playing(50), 1, undefined, SIZE, ['left', 'left']);
    expect(g.goal).toBe(50 - 2 * KEY_STEP);
    const wall = advance(playing(90), 1, undefined, SIZE, ['right']);
    expect(wall.goal).toBe(92);
  });

  it('throws at the lowest icicle overhead with Space', () => {
    const icicle = firstWhere(() => true);
    const g = upTo(playing(icicle.x), 0);
    const now = icicle.drop + 300;
    expect(aimOverhead(g, now)).toBe(0);
    const shot = advance(g, now, undefined, SIZE, ['space']);
    expect(shot.score).toBe(1);
    const none = advance(playing(ROCKS[0]?.x ?? 0), 10, undefined, SIZE, ['enter']);
    expect(none.bursts.at(-1)?.kind).toBe('miss');
  });
});
