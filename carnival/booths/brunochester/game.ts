/**
 * The game's rules: a round of catching the churros the fryer flips into the
 * air before they land in the snow. The booth keeps one `Game` between frames,
 * the only state it has, and `advance` moves it on from `time`.
 */
import type { Point } from '../../../src/northpole/diorama';
import type { SquarePointer } from '../../../src/northpole/square';
import { churroUnder, ROUND } from './flight';

/** How long the end of a round shows before a tap plays again, in ms. */
export const OVER_HOLD = 800;
/** How long a tap's puff of sugar, or a catch's "+1", stays where it landed, in ms. */
export const POP_LIFE = 900;

/** Where a tap landed, when, and whether it caught a churro. */
export interface Pop extends Point {
  at: number;
  caught: boolean;
}

/** All the booth remembers, for one visit. */
export interface Game {
  phase: 'rest' | 'playing' | 'over';
  roundStart: number;
  endedAt: number;
  score: number;
  best: number;
  /** The churros of this round caught so far. */
  caught: number[];
  pops: Pop[];
  /** The `time` of the last frame. */
  last: number;
}

/** The booth as a visit finds it: at rest, the fryer flipping churros for show. */
export function newGame(time: number): Game {
  return {
    phase: 'rest',
    roundStart: time,
    endedAt: time,
    score: 0,
    best: 0,
    caught: [],
    pops: [],
    last: time,
  };
}

/** A round whose time ran out by `time` ends at the moment it ran out, however late the frame. */
function endOnTime(game: Game, time: number): Game {
  const end = game.roundStart + ROUND;
  if (game.phase !== 'playing' || time < end) return game;
  return { ...game, phase: 'over', endedAt: end, best: Math.max(game.best, game.score) };
}

/** `presses` taps at `point` in a round: each catches the nearest churro still in the air. */
function catchAt(game: Game, time: number, point: Point, presses: number): Game {
  let next = game;
  for (let n = 0; n < presses; n++) {
    const k = churroUnder(next.roundStart, time, point, next.caught);
    if (k === undefined) {
      if (n === 0) next = { ...next, pops: [...next.pops, { at: time, ...point, caught: false }] };
      break;
    }
    next = {
      ...next,
      score: next.score + 1,
      caught: [...next.caught, k],
      pops: [...next.pops, { at: time, ...point, caught: true }],
    };
  }
  return next;
}

/**
 * The game one frame on, at `time`, with the pointer as it is now. The round's
 * end is judged first, at its own time, and only then do this frame's taps
 * act: the first tap at rest starts a round, a tap at the end plays again, and
 * taps in a round catch churros.
 */
export function advance(
  game: Game,
  time: number,
  pointer: SquarePointer | undefined,
  size: number,
): Game {
  if (time < game.last) return newGame(time);
  let next = endOnTime(game, time);
  next = { ...next, last: time, pops: next.pops.filter((p) => time - p.at < POP_LIFE) };
  if (!pointer || pointer.presses < 1) return next;
  if (next.phase === 'over' && time - next.endedAt < OVER_HOLD) return next;
  const point = { x: (pointer.x * 100) / size, y: (pointer.y * 100) / size };
  if (next.phase !== 'playing') {
    const pop = { at: time, ...point, caught: false };
    return { ...next, phase: 'playing', roundStart: time, score: 0, caught: [], pops: [pop] };
  }
  return catchAt(next, time, point, pointer.presses);
}
