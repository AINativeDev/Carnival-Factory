/**
 * The game's rules: a round of squashing the bugs that crawl out of the code
 * before they get away into production. The booth keeps one `Game` between
 * frames, the only state it has, and `advance` moves it on from `time`.
 */
import type { Point } from '../../../src/northpole/diorama';
import type { SquarePointer } from '../../../src/northpole/square';
import { BUG_LIFE, BUGS_PER_ROUND, bugUnder, hatchOf, ROUND } from './bugs';

/** How long the end of a round shows before a tap plays again, in ms. */
export const OVER_HOLD = 800;
/** How long a squash's tick or a miss's puff stays where the tap landed, in ms. */
export const SQUASH_LIFE = 900;

/** Where a tap landed, and whether it fixed a bug. */
export interface Squash extends Point {
  at: number;
  hit: boolean;
}

/** All the booth remembers, for one visit. */
export interface Game {
  phase: 'rest' | 'playing' | 'over';
  roundStart: number;
  endedAt: number;
  score: number;
  best: number;
  /** The bugs of this round squashed so far. */
  fixed: number[];
  squashes: Squash[];
  /** The `time` of the last frame. */
  last: number;
}

/** The booth as a visit finds it: at rest, the coder typing away. */
export function newGame(time: number): Game {
  return {
    phase: 'rest',
    roundStart: time,
    endedAt: time,
    score: 0,
    best: 0,
    fixed: [],
    squashes: [],
    last: time,
  };
}

/**
 * How many bugs of the round got away by `time`: crawled their whole way
 * unfixed, or were still out when the time ran up, so the end's totals add up.
 */
export function escaped(game: Game, time: number): number {
  if (game.phase === 'rest') return 0;
  if (time >= game.roundStart + ROUND) return BUGS_PER_ROUND - game.fixed.length;
  let away = 0;
  for (let k = 0; k < BUGS_PER_ROUND; k++)
    if (hatchOf(game.roundStart, k) + BUG_LIFE <= time && !game.fixed.includes(k)) away++;
  return away;
}

/** A round whose time ran out by `time` ends at the moment it ran out, however late the frame. */
function endOnTime(game: Game, time: number): Game {
  const end = game.roundStart + ROUND;
  if (game.phase !== 'playing' || time < end) return game;
  return { ...game, phase: 'over', endedAt: end, best: Math.max(game.best, game.score) };
}

/** `presses` taps at `point` in a round: each squashes the nearest bug still out there. */
function squashAt(game: Game, time: number, point: Point, presses: number): Game {
  let next = game;
  for (let n = 0; n < presses; n++) {
    const k = bugUnder(next.roundStart, time, point, next.fixed);
    if (k === undefined) {
      if (n === 0)
        next = { ...next, squashes: [...next.squashes, { at: time, ...point, hit: false }] };
      break;
    }
    next = {
      ...next,
      score: next.score + 1,
      fixed: [...next.fixed, k],
      squashes: [...next.squashes, { at: time, ...point, hit: true }],
    };
  }
  return next;
}

/**
 * The game one frame on, at `time`, with the pointer as it is now. The round's
 * end is judged first, at its own time, and only then do this frame's taps
 * act: the first tap at rest starts a round, a tap at the end plays again, and
 * taps in a round squash bugs.
 */
export function advance(
  game: Game,
  time: number,
  pointer: SquarePointer | undefined,
  size: number,
): Game {
  if (time < game.last) return newGame(time);
  let next = endOnTime(game, time);
  next = { ...next, last: time, squashes: next.squashes.filter((s) => time - s.at < SQUASH_LIFE) };
  if (!pointer || pointer.presses < 1) return next;
  if (next.phase === 'over' && time - next.endedAt < OVER_HOLD) return next;
  if (next.phase !== 'playing')
    return { ...next, phase: 'playing', roundStart: time, score: 0, fixed: [], squashes: [] };
  const point = { x: (pointer.x * 100) / size, y: (pointer.y * 100) / size };
  return squashAt(next, time, point, pointer.presses);
}
