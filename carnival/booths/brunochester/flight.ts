/**
 * The churros the fryer flips into the air: when each one is launched in a
 * round, the arc it flies from the hatch up over the snow and back down, and
 * which one a tap catches. Every flight is worked out from `time` and its
 * number alone, so the booth keeps nothing of them between frames.
 */
import type { Point } from '../../../src/northpole/diorama';

/** How long a round of catching lasts, in ms. */
export const ROUND = 30_000;
/** How long one churro is in the air, from the fryer to the snow, in ms. */
export const FLIGHT = 2_800;
/** How many churros the fryer flips in one round. */
export const CHURROS_PER_ROUND = 26;
/** How near a tap must land to a churro to catch it, in the drawing's 100 units. */
export const REACH = 8;
/** Where the churros leave the fryer, at the cart's serving hatch. */
export const FRYER: Point = { x: 41, y: 57 };
/** How often a churro flies up while nobody is playing, so the map's view keeps moving, in ms. */
const DEMO_EVERY = 1_400;

/** A churro in the air: which one, where it is, and how far round it has spun. */
export interface Churro extends Point {
  k: number;
  spin: number;
}

/** A steady pseudo-random number from 0 to 1 for churro `k`'s `n`th choice. */
export function pick(k: number, n: number): number {
  const s = Math.sin(k * 12.9898 + n * 78.233) * 43_758.5453;
  return s - Math.floor(s);
}

/**
 * When churro `k` of a round that started at `start` leaves the fryer: the
 * first a moment after the tap, then faster and faster as the round goes on.
 */
export function launchOf(start: number, k: number): number {
  const s = k / CHURROS_PER_ROUND;
  return start + 500 + (ROUND - 3_400) * (s * 1.4 - s * s * 0.4);
}

/** Where churro `k` is `age` ms after it left the fryer: up in an arc, landing somewhere on the snow. */
export function churroAt(k: number, age: number): Churro {
  const s = Math.min(Math.max(age / FLIGHT, 0), 1);
  const landX = 10 + pick(k, 1) * 80;
  const landY = 72 + pick(k, 2) * 14;
  const rise = 36 + pick(k, 3) * 16;
  const turns = (pick(k, 4) < 0.5 ? -1 : 1) * (1.2 + pick(k, 5) * 1.6);
  return {
    k,
    x: FRYER.x + (landX - FRYER.x) * s,
    y: FRYER.y + (landY - FRYER.y) * s - 4 * rise * s * (1 - s),
    spin: k * 1.3 + s * turns * Math.PI * 2,
  };
}

/** The churros of a round in the air at `time`: launched, not yet down, and not caught. */
export function churrosOut(start: number, time: number, caught: readonly number[]): Churro[] {
  const out: Churro[] = [];
  for (let k = 0; k < CHURROS_PER_ROUND; k++) {
    const age = time - launchOf(start, k);
    if (age >= 0 && age < FLIGHT && !caught.includes(k)) out.push(churroAt(k, age));
  }
  return out;
}

/** The churro of a round nearest a tap at `point` at `time`, within reach, or undefined. */
export function churroUnder(
  start: number,
  time: number,
  point: Point,
  caught: readonly number[],
): number | undefined {
  let best: { k: number; d: number } | undefined;
  for (const c of churrosOut(start, time, caught)) {
    const d = Math.hypot(c.x - point.x, c.y - point.y);
    if (d <= REACH && (!best || d < best.d)) best = { k: c.k, d };
  }
  return best?.k;
}

/** How many of a round's churros fell in the snow uncaught by `time`. */
export function dropped(start: number, time: number, caught: readonly number[]): number {
  let n = 0;
  for (let k = 0; k < CHURROS_PER_ROUND; k++)
    if (launchOf(start, k) + FLIGHT <= time && !caught.includes(k)) n++;
  return n;
}

/** The churros flipped up for show while nobody is playing: one every `DEMO_EVERY`, never caught. */
export function demoOut(time: number): Churro[] {
  const out: Churro[] = [];
  const last = Math.floor(time / DEMO_EVERY);
  for (let k = last; k > last - 3 && k >= 0; k--) {
    const age = time - k * DEMO_EVERY;
    if (age < FLIGHT) out.push(churroAt(k + 1_000, age));
  }
  return out;
}
