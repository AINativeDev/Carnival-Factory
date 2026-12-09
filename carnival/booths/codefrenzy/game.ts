/**
 * The game: a round of filling orders before time runs out. Each order names
 * a flavour; a tap on its cauldron (or the cat behind it) serves a mug of it,
 * and a tap on another is a mix-up. The booth keeps one `Game` between frames,
 * the only state it has, and `advance` moves it on from `time`.
 */
import type { SquarePointer } from '../../../src/northpole/square';
import { cauldronUnder, type Spot } from './stand';

/** How long a round lasts, in ms. */
export const ROUND = 30_000;
/** How long the end of a round shows before a tap plays again, in ms. */
export const OVER_HOLD = 800;
/** How long a served mug, or a mix-up, stays in the air, in ms. */
export const SERVE_LIFE = 1_400;

/** The flavours orders ask for, round and round: every one often, never one twice running. */
const ORDERS = [1, 2, 0, 2, 1, 0, 1, 0, 2, 0, 2, 1];

/** A tap on a cauldron: when, which, where, and whether it was the flavour ordered. */
export interface Serve {
  at: number;
  cauldron: number;
  right: boolean;
  x: number;
  y: number;
}

/** All the booth remembers, for one visit. */
export interface Game {
  phase: 'rest' | 'playing' | 'over';
  roundStart: number;
  endedAt: number;
  score: number;
  best: number;
  /** How many orders have been filled this round, which picks the next one. */
  orders: number;
  serves: Serve[];
  /** The `time` of the last frame. */
  last: number;
}

/** The flavour, by cauldron, that order `n` of a round asks for. */
export function orderOf(n: number): number {
  return ORDERS.at(n % ORDERS.length) ?? 0;
}

/** The station as a visit finds it: at rest, the cats brewing on their own. */
export function newGame(time: number): Game {
  return {
    phase: 'rest',
    roundStart: time,
    endedAt: time,
    score: 0,
    best: 0,
    orders: 0,
    serves: [],
    last: time,
  };
}

/** A round whose time ran out by `time` ends at the moment it ran out, however late the frame. */
function endOnTime(game: Game, time: number): Game {
  const end = game.roundStart + ROUND;
  if (game.phase !== 'playing' || time < end) return game;
  return { ...game, phase: 'over', endedAt: end, best: Math.max(game.best, game.score) };
}

/** A tap at `point` during a round: a mug from the cauldron it's over, right or wrong, or nothing. */
function serveAt(game: Game, time: number, point: Spot): Game {
  const cauldron = cauldronUnder(point);
  if (cauldron === undefined) return game;
  const right = cauldron === orderOf(game.orders);
  return {
    ...game,
    score: game.score + (right ? 1 : 0),
    orders: game.orders + (right ? 1 : 0),
    serves: [...game.serves, { at: time, cauldron, right, ...point }],
  };
}

/**
 * The game one frame on, at `time`, with the pointer as it is now. The round's
 * end is judged first, at its own time, and only then do this frame's taps
 * act: the first tap at rest starts a round, a tap at the end plays again, and
 * a tap in a round serves at most one mug.
 */
export function advance(
  game: Game,
  time: number,
  pointer: SquarePointer | undefined,
  size: number,
): Game {
  if (time < game.last) return newGame(time);
  let next = endOnTime(game, time);
  next = { ...next, last: time, serves: next.serves.filter((s) => time - s.at < SERVE_LIFE) };
  if (!pointer || pointer.presses < 1) return next;
  if (next.phase === 'over' && time - next.endedAt < OVER_HOLD) return next;
  if (next.phase !== 'playing')
    next = { ...next, phase: 'playing', roundStart: time, score: 0, orders: 0, serves: [] };
  return serveAt(next, time, { x: (pointer.x * 100) / size, y: (pointer.y * 100) / size });
}

/** The latest tap on cauldron `cat` still in the air, if there is one. */
export function latestServe(game: Game, cat: number): Serve | undefined {
  let latest: Serve | undefined;
  for (const serve of game.serves) if (serve.cauldron === cat) latest = serve;
  return latest;
}

/** How far cat `cat` is through serving the latest tap on its cauldron, from 0 to 1, or undefined when it isn't. */
export function busyCat(game: Game, cat: number, time: number): number | undefined {
  const serve = latestServe(game, cat);
  const age = serve ? time - serve.at : SERVE_LIFE;
  return age < SERVE_LIFE ? age / SERVE_LIFE : undefined;
}
