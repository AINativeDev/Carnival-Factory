/**
 * The presents the rocket drops on tiny parachutes while it loops: when each
 * one leaves the rocket, where it drifts as it falls, when it sinks into the
 * snow, and whether a tap caught it. Worked out from the time since liftoff
 * alone, like the flight itself.
 */
import type { Point } from '../../../src/northpole/diorama';
import { ASCENT, rocketAt } from './flight';

/** How many presents each flight drops. */
export const DROPS = 5;
/** When, in ms after liftoff, the first present leaves the rocket. */
export const DROP_FROM = ASCENT * 0.7;
/** How long, in ms, between one present and the next. */
export const DROP_EVERY = 550;
/** How fast a present drifts down, in the drawing's units per ms. */
export const FALL = 0.018;
/** The height where a present reaches the snow in front of the pad. */
export const SNOWLINE = 77;
/** How long, in ms, a landed present takes to sink into the snow. */
export const SINK = 400;
/** How near, in the drawing's units, a tap must land to a present to catch it. */
export const REACH = 5.5;

/** One present in the air: which drop it is, where its box hangs, and how far it has sunk, 0 to 1. */
export interface Present extends Point {
  n: number;
  sunk: number;
}

/** Present `n`, `since` ms after liftoff, or undefined before it drops and once it has sunk. */
export function presentAt(n: number, since: number): Present | undefined {
  const dropped = DROP_FROM + n * DROP_EVERY;
  const age = since - dropped;
  if (age < 0) return undefined;
  const from = rocketAt(dropped);
  const fallen = from.y + 3 + FALL * age;
  const landedFor = fallen <= SNOWLINE ? 0 : (fallen - SNOWLINE) / FALL;
  if (landedFor > SINK) return undefined;
  return {
    n,
    x: from.x + Math.sin(age / 700 + n * 1.7) * 2.5,
    y: Math.min(fallen, SNOWLINE),
    sunk: landedFor / SINK,
  };
}

/** Every present in the air `since` ms after liftoff that nobody has caught yet. */
export function presentsAt(since: number, taken: readonly number[]): Present[] {
  const out: Present[] = [];
  for (let n = 0; n < DROPS; n++) {
    const present = presentAt(n, since);
    if (present && !taken.includes(n)) out.push(present);
  }
  return out;
}

/** The present a tap at `at` catches `since` ms after liftoff: one still falling, box or parachute. */
export function presentHit(
  since: number,
  taken: readonly number[],
  at: Point,
): Present | undefined {
  return presentsAt(since, taken).find(
    (present) => present.sunk === 0 && Math.hypot(present.x - at.x, present.y - 2 - at.y) < REACH,
  );
}
