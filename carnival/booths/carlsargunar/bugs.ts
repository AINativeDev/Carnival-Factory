/**
 * The bugs that crawl out of the code: when each one hatches in a round, the
 * path it crawls from one spot on the desk, the screen or the snow to another,
 * and which one a tap lands on. Every bug is worked out from the round's start
 * and the time, so the booth remembers only which ones were fixed.
 */
import type { Point } from '../../../src/northpole/diorama';

/** How long a round lasts, in ms. */
export const ROUND = 30_000;
/** How long after the round starts the first bug hatches, in ms. */
const FIRST_BUG = 500;
/** How long between one bug hatching and the next, in ms. */
const HATCH_EVERY = 850;
/** How long a bug crawls before it gets away into production, in ms. */
export const BUG_LIFE = 2_800;
/** How far from a bug, in the drawing's 100 units, a tap still squashes it. */
export const REACH = 6;
/** How many bugs hatch in one round. */
export const BUGS_PER_ROUND = Math.ceil((ROUND - FIRST_BUG) / HATCH_EVERY);
/** How often a wanderer crosses the desk while nobody plays, in ms. */
const WANDER_EVERY = 4_000;

/** Where bugs crawl from and to: on the monitor, along the desk and out on the snow. */
export const CRAWL_SPOTS: readonly Point[] = [
  { x: 57, y: 28 },
  { x: 68, y: 34 },
  { x: 59, y: 41 },
  { x: 38, y: 47 },
  { x: 50, y: 56 },
  { x: 64, y: 60 },
  { x: 74, y: 56 },
  { x: 24, y: 68 },
  { x: 36, y: 77 },
  { x: 60, y: 79 },
  { x: 80, y: 68 },
];

/** A bug that is out this frame: which one, where it is, how long it has crawled and which way it heads. */
export interface Crawler {
  k: number;
  at: Point;
  age: number;
  heading: number;
}

/** When bug `k` of the round that started at `roundStart` hatches. */
export function hatchOf(roundStart: number, k: number): number {
  return roundStart + FIRST_BUG + k * HATCH_EVERY;
}

/** The spot a bug crawls from and the one it crawls to, never the same one. */
function trail(k: number): [Point, Point] {
  const n = CRAWL_SPOTS.length;
  const from = (k * 7 + 3) % n;
  const to = (from + 1 + ((k * 5) % (n - 1))) % n;
  return [CRAWL_SPOTS[from] ?? { x: 50, y: 50 }, CRAWL_SPOTS[to] ?? { x: 50, y: 60 }];
}

/** Which way bug `k` heads, in radians, 0 to the right. */
function headingOf(k: number): number {
  const [from, to] = trail(k);
  return Math.atan2(to.y - from.y, to.x - from.x);
}

/** Where bug `k` is, `age` ms after it hatched: along its trail with a little scuttling wiggle. */
export function bugAt(k: number, age: number): Point {
  const [from, to] = trail(k);
  const t = Math.min(1, Math.max(0, age / BUG_LIFE));
  const heading = headingOf(k);
  const wiggle = Math.sin(age / 140 + k) * 1.4 * Math.sin(Math.PI * t);
  return {
    x: from.x + (to.x - from.x) * t - Math.sin(heading) * wiggle,
    y: from.y + (to.y - from.y) * t + Math.cos(heading) * wiggle,
  };
}

/** The bugs out at `time` in the round that started at `roundStart`, leaving out the ones `fixed`. */
export function bugsOut(roundStart: number, time: number, fixed: readonly number[]): Crawler[] {
  const out: Crawler[] = [];
  for (let k = 0; k < BUGS_PER_ROUND; k++) {
    const age = time - hatchOf(roundStart, k);
    if (age >= 0 && age < BUG_LIFE && !fixed.includes(k))
      out.push({ k, at: bugAt(k, age), age, heading: headingOf(k) });
  }
  return out;
}

/** The bug a tap at `point` squashes at `time`: the nearest one out within reach, if any. */
export function bugUnder(
  roundStart: number,
  time: number,
  point: Point,
  fixed: readonly number[],
): number | undefined {
  let best: number | undefined;
  let nearest = REACH;
  for (const bug of bugsOut(roundStart, time, fixed)) {
    const away = Math.hypot(bug.at.x - point.x, bug.at.y - point.y);
    if (away <= nearest) {
      nearest = away;
      best = bug.k;
    }
  }
  return best;
}

/** The one bug that wanders across the scene at `time` while nobody plays, hinting at the game. */
export function wanderer(time: number): Crawler {
  const k = Math.floor(time / WANDER_EVERY);
  const age = time - k * WANDER_EVERY;
  return { k, at: bugAt(k, age), age, heading: headingOf(k) };
}
