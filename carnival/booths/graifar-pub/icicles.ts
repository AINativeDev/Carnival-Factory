/**
 * Where everything stands in the ice cave, and when each icicle falls. A
 * round's icicles follow one fixed schedule from the moment it starts, so the
 * booth keeps no list of them: icicle `k` of a round always lets go at the same
 * time, over the same place, and falls a little faster than the one before.
 * The drawing runs in 100 units each way, as the diorama's do.
 */

/** How high the cave's ceiling hangs, where icicles let go. */
export const CEILING = 15;
/** The cave floor the elf runs on, where an icicle shatters if nothing stops it. */
export const FLOOR = 84;
/** How long an icicle trembles at the ceiling before it drops, in ms: the warning. */
const WOBBLE = 450;
/** How long after a round starts the first icicle trembles, in ms. */
const LEAD = 1_200;
/** How long an icicle is from its root to its tip, in units. */
export const ICICLE_LENGTH = 11;
/** How far the elf runs each way from the cave's middle. */
export const RUN_EDGE = { left: 8, right: 92 };

/** One falling icicle: which one of its round, over where, when it trembles, drops, and how long it falls. */
export interface Icicle {
  k: number;
  x: number;
  start: number;
  drop: number;
  fall: number;
}

/** An ice rock the elf can hide behind: where its middle stands, how wide and how tall. */
export interface RockPlace {
  x: number;
  w: number;
  h: number;
}

/** The three ice rocks along the floor, left, middle and right. */
export const ROCKS: readonly RockPlace[] = [
  { x: 22, w: 14, h: 11 },
  { x: 50, w: 13, h: 10 },
  { x: 78, w: 14, h: 11 },
];

/** Where an ice rock's base meets the floor: a little in front of the elf, so it hides them. */
export const ROCK_BASE = FLOOR + 3;

/** A steady, made-up fraction from 0 to 1 for `n`, so every round's icicles fall in the same places. */
export function scatter(n: number): number {
  const s = Math.sin(n * 12.9898 + 4.1) * 43_758.5453;
  return s - Math.floor(s);
}

/** The wait between icicle `j` and the next, in ms: shorter as the round goes on, never under 452. */
function gapAfter(j: number): number {
  return 1_100 - 18 * Math.min(j, 36);
}

/** Icicle `k` of a round that started at `roundStart`. */
export function icicleAt(k: number, roundStart: number): Icicle {
  let start = roundStart + LEAD;
  for (let j = 0; j < k; j++) start += gapAfter(j);
  return {
    k,
    x: 10 + 80 * scatter(k),
    start,
    drop: start + WOBBLE,
    fall: Math.max(1_000, 1_900 - 22 * k),
  };
}

/** How far down the cave an icicle's tip is at `time`, falling faster and faster like anything dropped. */
export function tipAt(icicle: Icicle, time: number): number {
  const p = Math.min(1, Math.max(0, (time - icicle.drop) / icicle.fall));
  return CEILING + ICICLE_LENGTH + (FLOOR - CEILING - ICICLE_LENGTH) * p * p;
}

/** When an icicle's tip comes down to `y`, or lands on the floor if `y` is below it. */
export function timeAtDepth(icicle: Icicle, y: number): number {
  const span = FLOOR - CEILING - ICICLE_LENGTH;
  const p = Math.min(1, Math.max(0, (y - CEILING - ICICLE_LENGTH) / span));
  return icicle.drop + icicle.fall * Math.sqrt(p);
}

/** The ice rock over whose top `x` lies, by its place in `ROCKS`, or undefined. */
export function rockOver(x: number): number | undefined {
  const n = ROCKS.findIndex((rock) => Math.abs(x - rock.x) < rock.w / 2);
  return n < 0 ? undefined : n;
}

/** How long an icicle at rest falls before the elf's snowball meets it, as a share of its fall. */
const REST_MEET = 0.55;
/** How often an icicle trembles loose while nobody plays, in ms. */
export const REST_EVERY = 1_700;

/** The icicle falling at rest in show `n`, which the elf always shatters halfway down. */
export function restIcicle(n: number): Icicle & { meet: number } {
  const start = n * REST_EVERY;
  const fall = 1_700;
  const drop = start + WOBBLE;
  return { k: n, x: 14 + 72 * scatter(n + 101), start, drop, fall, meet: drop + fall * REST_MEET };
}

/** Where the elf strolls at rest, at `time`: slowly back and forth across the middle. */
export function restElf(time: number): number {
  return 50 + 18 * Math.sin(time / 2_600);
}
