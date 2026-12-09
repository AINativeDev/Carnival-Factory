/**
 * The game's rules: a round of casting as many spells as you can before time
 * runs out, catching the cart wherever it pops up. The booth keeps one `Game`
 * between frames, the only state it has, and `advance` moves it on from `time`.
 */
import type { SquarePointer } from '../../../src/northpole/square';
import { APPLES, appleUnder, applePoints, spellFor } from './apples';
import { CATCHABLE, cartAt, type Hops, hopsFrom } from './hops';

/** How long a round lasts, in ms. */
export const ROUND = 30_000;
/** How often the cart hops while a round is on, in ms. */
const QUICK_HOP = 2_600;
/** How often the cart hops while it waits for someone to play, in ms. */
const IDLE_HOP = 5_200;
/** How long a picked apple takes to grow back, in ms. */
export const REGROW = 1_200;
/** How long the end of a round shows before a tap plays again, in ms. */
export const OVER_HOLD = 800;
/** How long a spell's words and sparkles stay in the air, in ms. */
export const CAST_LIFE = 2_200;

/** One apple's place on the counter: when it was last picked, and how many have been. */
interface ApplePlace {
  pickedAt: number;
  eaten: number;
}

/** A tap that landed: the spell an apple let out, or just a sparkle where it missed. */
export interface Cast {
  at: number;
  x: number;
  y: number;
  spell?: string;
}

/** All the booth remembers, for one visit. */
export interface Game {
  phase: 'rest' | 'playing' | 'over';
  roundStart: number;
  endedAt: number;
  score: number;
  best: number;
  apples: ApplePlace[];
  casts: Cast[];
  hops: Hops;
  /** The `time` of the last frame. */
  last: number;
}

/** The booth as a visit finds it: at rest, every apple on the counter, the cart in the middle. */
export function newGame(time: number): Game {
  return {
    phase: 'rest',
    roundStart: time,
    endedAt: time,
    score: 0,
    best: 0,
    apples: Array.from({ length: APPLES }, () => ({ pickedAt: -Infinity, eaten: 0 })),
    casts: [],
    hops: { epoch: time, period: IDLE_HOP, first: 0 },
    last: time,
  };
}

/** Whether apple `n` is on the counter at `time`, grown back since it was last picked. */
function isGrown(game: Game, n: number, time: number): boolean {
  const apple = game.apples.at(n);
  return apple !== undefined && time - apple.pickedAt >= REGROW;
}

function startRound(game: Game, time: number): Game {
  return {
    ...game,
    phase: 'playing',
    roundStart: time,
    score: 0,
    hops: hopsFrom(game.hops, time, QUICK_HOP),
  };
}

/** A round whose time ran out by `time` ends at the moment it ran out, however late the frame. */
function endOnTime(game: Game, time: number): Game {
  const end = game.roundStart + ROUND;
  if (game.phase !== 'playing' || time < end) return game;
  return {
    ...game,
    phase: 'over',
    endedAt: end,
    best: Math.max(game.best, game.score),
    hops: hopsFrom(game.hops, end, IDLE_HOP),
  };
}

/** A tap at `point`, in the drawing's 100 units, during a round: an apple's spell, or a sparkle. */
function tapAt(game: Game, time: number, point: { x: number; y: number }): Game {
  const place = cartAt(game.hops, time);
  // A tap on an apple that hasn't grown back misses, rather than picking its neighbour.
  const nearest = place.scale < CATCHABLE ? undefined : appleUnder(applePoints(place, time), point);
  const picked = nearest !== undefined && isGrown(game, nearest, time) ? nearest : undefined;
  const apple = picked === undefined ? undefined : game.apples.at(picked);
  if (picked === undefined || !apple)
    return { ...game, casts: [...game.casts, { at: time, ...point }] };
  const spell = spellFor(picked, apple.eaten);
  return {
    ...game,
    score: game.score + 1,
    apples: game.apples.map((a, n) => (n === picked ? { pickedAt: time, eaten: a.eaten + 1 } : a)),
    casts: [...game.casts, { at: time, ...point, spell }],
  };
}

/**
 * The game one frame on, at `time`, with the pointer as it is now. The round's
 * end is judged first, at its own time, and only then do this frame's taps
 * act: the first tap at rest starts a round, a tap at the end plays again, and
 * every tap in a round casts at most one spell.
 */
export function advance(
  game: Game,
  time: number,
  pointer: SquarePointer | undefined,
  size: number,
): Game {
  if (time < game.last) return newGame(time);
  let next = endOnTime(game, time);
  next = { ...next, last: time, casts: next.casts.filter((c) => time - c.at < CAST_LIFE) };
  if (!pointer || pointer.presses < 1) return next;
  if (next.phase === 'over' && time - next.endedAt < OVER_HOLD) return next;
  if (next.phase !== 'playing') next = startRound(next, time);
  return tapAt(next, time, { x: (pointer.x * 100) / size, y: (pointer.y * 100) / size });
}

/** How hard the elves are partying at `time`, from 0 to 1: all out just after a spell, fading as it drifts off. */
export function party(game: Game, time: number): number {
  let strength = 0;
  for (const cast of game.casts) {
    const age = time - cast.at;
    if (cast.spell !== undefined && age >= 0 && age < CAST_LIFE)
      strength = Math.max(strength, 1 - age / CAST_LIFE);
  }
  return strength;
}
