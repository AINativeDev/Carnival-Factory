/**
 * The game's rules: a round of picking the apple each guest asks for, red or
 * yellow, before time runs out. A right one is glazed and handed over for a
 * point; a wrong one is glazed all the same and goes on the rack, and the guest
 * shakes their head. The booth keeps one `Game` between frames, the only state
 * it has, and `advance` moves it on from `time`.
 */
import type { Point } from '../../../src/northpole/diorama';
import type { SquarePointer } from '../../../src/northpole/square';
import { PICK_LIFE } from './flight';
import { type AppleColour, appleUnder, orderFor, TREE_APPLES } from './orchard';

/** How long a round lasts, in ms. */
export const ROUND = 30_000;
/** How long a picked apple takes to grow back on its branch, in ms. */
export const REGROW = 1_800;
/** How long the end of a round shows before a tap plays again, in ms. */
export const OVER_HOLD = 800;
/** How long the sugar from a tap hangs in the air, in ms. */
export const TAP_LIFE = 900;
/** How long a guest cheers once their candy apple reaches them, in ms. */
export const CHEER = 1_200;
/** How often the stand glazes an apple on its own while nobody plays, in ms. */
const SHOW_EVERY = 3_000;

/** An apple on its way through the stand: when it was picked, which one, and whether it was the one asked for. */
export interface Pick {
  at: number;
  apple: number;
  good: boolean;
}

/** Where a tap landed, and whether it picked an apple. */
export interface Tap extends Point {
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
  picks: Pick[];
  taps: Tap[];
  /** When the guest last got the wrong colour. */
  grumbleAt: number;
  /** The `time` of the last frame. */
  last: number;
}

/** The booth as a visit finds it: at rest, every apple on its tree. */
export function newGame(time: number): Game {
  return {
    phase: 'rest',
    roundStart: time,
    endedAt: time,
    score: 0,
    best: 0,
    picks: [],
    taps: [],
    grumbleAt: -Infinity,
    last: time,
  };
}

/** The apples the stand glazes on its own at `time` while nobody plays: this one, and the one before, still cheering. */
export function showOff(time: number): Pick[] {
  const k = Math.floor(time / SHOW_EVERY);
  return [k - 1, k].map((n) => ({
    at: n * SHOW_EVERY,
    apple: (((n * 3) % TREE_APPLES.length) + TREE_APPLES.length) % TREE_APPLES.length,
    good: true,
  }));
}

/** The picks on their way at `time`: the player's, or the stand's own while it is at rest. */
export function picksAt(game: Game, time: number): Pick[] {
  return game.phase === 'rest' ? showOff(time) : game.picks;
}

/** How far apple `n` has grown back at `time`, from 0 just picked to 1 ripe on its branch. */
export function ripeness(picks: readonly Pick[], n: number, time: number): number {
  let ripe = 1;
  for (const pick of picks) {
    const age = time - pick.at;
    if (pick.apple === n && age >= 0) ripe = Math.min(ripe, age / REGROW);
  }
  return ripe;
}

/** The colour the guest at the counter wants at `time`. */
export function wanted(game: Game, time: number) {
  if (game.phase !== 'rest') return orderFor(game.score);
  const current = showOff(time).at(-1);
  return TREE_APPLES.at(current?.apple ?? 0)?.colour ?? 'red';
}

/** How hard the guest is cheering at `time`, from 0 to 1: all out as a right apple reaches them, fading after. */
export function cheer(picks: readonly Pick[], time: number): number {
  let strength = 0;
  for (const pick of picks) {
    const since = time - pick.at - PICK_LIFE;
    if (pick.good && since >= 0 && since < CHEER) strength = Math.max(strength, 1 - since / CHEER);
  }
  return strength;
}

/** A round whose time ran out by `time` ends at the moment it ran out, however late the frame. */
function endOnTime(game: Game, time: number): Game {
  const end = game.roundStart + ROUND;
  if (game.phase !== 'playing' || time < end) return game;
  return { ...game, phase: 'over', endedAt: end, best: Math.max(game.best, game.score) };
}

/** A tap at `point` during a round: picks the ripe apple under it, judged against `order`, or just scatters a little sugar. */
function tapAt(game: Game, time: number, point: Point, order: AppleColour): Game {
  const n = appleUnder(point);
  const apple = n === undefined ? undefined : TREE_APPLES.at(n);
  if (n === undefined || !apple || ripeness(game.picks, n, time) < 1)
    return { ...game, taps: [...game.taps, { at: time, ...point, hit: false }] };
  const good = apple.colour === order;
  return {
    ...game,
    score: good ? game.score + 1 : game.score,
    grumbleAt: good ? game.grumbleAt : time,
    picks: [...game.picks, { at: time, apple: n, good }],
    taps: [...game.taps, { at: time, ...point, hit: true }],
  };
}

/**
 * The game one frame on, at `time`, with the pointer as it is now. The round's
 * end is judged first, at its own time, and only then do this frame's taps
 * act: the first tap at rest starts a round, a tap at the end plays again, and
 * every tap in a round picks at most one apple.
 */
export function advance(
  game: Game,
  time: number,
  pointer: SquarePointer | undefined,
  size: number,
): Game {
  if (time < game.last) return newGame(time);
  let next = endOnTime(game, time);
  next = {
    ...next,
    last: time,
    picks: next.picks.filter((p) => time - p.at < PICK_LIFE + CHEER),
    taps: next.taps.filter((t) => time - t.at < TAP_LIFE),
  };
  if (!pointer || pointer.presses < 1) return next;
  if (next.phase === 'over' && time - next.endedAt < OVER_HOLD) return next;
  // The tap answers the order the bubble showed on the last frame drawn, not the new round's first or a later one.
  const order = wanted(next, game.last);
  if (next.phase !== 'playing')
    next = { ...next, phase: 'playing', roundStart: time, score: 0, picks: [] };
  return tapAt(next, time, { x: (pointer.x * 100) / size, y: (pointer.y * 100) / size }, order);
}
