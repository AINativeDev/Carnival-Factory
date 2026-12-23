/**
 * The booth's rules: each tap on the crystal summons an artifact not yet in
 * the visit's collection, a card tells its story for a while, and once all
 * twelve are found the collection is complete and a tap begins a new journey.
 * The booth keeps one `Game` between frames, the only state it has, and
 * everything that moves is drawn from `time`.
 */
import type { Point } from '../../../src/northpole/diorama';
import type { SquarePointer } from '../../../src/northpole/square';
import { ARTIFACTS } from './artifacts';

/** How long, in ms, a summoned artifact's card stays before the crystal rests again. */
export const REVEAL_FOR = 7_000;
/** How long, in ms, an artifact takes to materialize out of the crystal's light. */
export const MATERIALIZE = 900;
/** How long, in ms, the sparkle where a tap landed takes to fade. */
export const BURST_FOR = 1_200;
/** How long, in ms, the completed collection shows before a tap begins again. */
export const COMPLETE_HOLD = 1_500;
/** Before anyone taps, the crystal shows the next artifact every this many ms. */
export const DEMO_EVERY = 6_000;

/** Where a tap landed, in the drawing's 100 units, and when. */
export interface Tap extends Point {
  at: number;
}

/** All the booth remembers, for one visit. */
export interface Game {
  /** The artifacts found this journey, by their place in `ARTIFACTS`, in the order found. */
  found: number[];
  /** The artifact last summoned, and when. */
  shown?: { index: number; at: number } | undefined;
  /** When the collection was completed, while it stays complete. */
  completedAt?: number | undefined;
  /** How many journeys through the collection this visit has begun. */
  journeys: number;
  /** The taps whose sparkles are still fading. */
  taps: Tap[];
  /** Where the pointer is, in the drawing's 100 units, while it is over the booth. */
  look?: Point | undefined;
  /** The `time` of the last frame. */
  last: number;
}

/** What the crystal shows now: an artifact, since when, and whether it is only the resting demo. */
export interface Showing {
  index: number;
  at: number;
  demo: boolean;
}

/** A steady scatter between 0 and 1 from a seed, so the same taps always summon the same things. */
export function scatter(seed: number): number {
  const s = Math.sin(seed * 12.9898 + 78.233) * 43_758.5453;
  return s - Math.floor(s);
}

/** An artifact not yet in `found`, picked by `seed`. */
export function choose(found: readonly number[], seed: number): number {
  const unseen = ARTIFACTS.map((_, n) => n).filter((n) => !found.includes(n));
  return unseen[Math.floor(scatter(seed) * unseen.length)] ?? 0;
}

/** The game at the start of a visit: an empty collection on the first journey. */
export function newGame(time: number): Game {
  return { found: [], journeys: 1, taps: [], last: time };
}

/** One tap at `time`: summons the next artifact, or begins a new journey once the last is done. */
function summon(game: Game, time: number, seed: number): Game {
  if (game.completedAt !== undefined) {
    if (time - game.completedAt < COMPLETE_HOLD) return game;
    return summon(
      { ...game, found: [], completedAt: undefined, journeys: game.journeys + 1 },
      time,
      seed,
    );
  }
  const index = choose(game.found, seed);
  const found = [...game.found, index];
  const complete = found.length === ARTIFACTS.length;
  return { ...game, found, shown: { index, at: time }, completedAt: complete ? time : undefined };
}

/** The game one frame on, at `time`, with the pointer as it is now over a `size` square. */
export function advance(
  game: Game,
  time: number,
  pointer: SquarePointer | undefined,
  size: number,
): Game {
  if (time < game.last) return newGame(time);
  const look = pointer && { x: (pointer.x * 100) / size, y: (pointer.y * 100) / size };
  let next: Game = {
    ...game,
    look,
    last: time,
    taps: game.taps.filter((t) => time - t.at <= BURST_FOR),
  };
  const at = { x: look?.x ?? 0, y: look?.y ?? 0, at: time };
  for (let n = 0; n < (pointer?.presses ?? 0); n++) {
    next = summon(next, time, Math.floor(time) + next.found.length * 31 + n * 7 + next.journeys);
    next = { ...next, taps: [...next.taps.slice(-5), at] };
  }
  return next;
}

/** What the crystal shows at `time`: the last summoned artifact, or before any tap a slow tour of them all. */
export function showing(game: Game, time: number): Showing | undefined {
  if (game.shown && time - game.shown.at < REVEAL_FOR) return { ...game.shown, demo: false };
  if (game.found.length > 0) return undefined;
  const turn = Math.floor(time / DEMO_EVERY);
  return { index: turn % ARTIFACTS.length, at: turn * DEMO_EVERY, demo: true };
}

/** How far an artifact summoned at `at` has materialized at `time`, from 0 to 1. */
export function materialized(at: number, time: number): number {
  return Math.min(1, Math.max(0, (time - at) / MATERIALIZE));
}
