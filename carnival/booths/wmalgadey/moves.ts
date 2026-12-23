/**
 * The hero's rising uppercut, the special move the cabinet's game shows off:
 * a crouch to wind up, a leap with the fist up into the ice block hanging over
 * the stage, a spark where it cracks and the wrestler across the stage hopping
 * to cheer. Nobody is ever hit: the block is the only target, as the house
 * rules ask (no violence, nobody shown hurt). Every pose comes from how long ago
 * the move started, so it plays the same at any frame rate. With nobody
 * playing, the demo throws one every five seconds, as the request asked.
 */

/** How long the hero crouches before leaping, in ms. */
const WIND_UP = 220;
/** How long the hero rises with the fist up, in ms. */
const RISE = 420;
/** How long the hero takes to drop back to the floor, in ms. */
const DROP = 320;
/** The whole move, from crouch to landing, in ms. */
export const MOVE = WIND_UP + RISE + DROP;
/** When the fist meets the ice block, in ms into the move. */
export const CONTACT = WIND_UP + 120;
/** How long a hit's pixel sparks fly, in ms. */
const SPARK = 450;
/** How long the wrestler hops to cheer a hit, in ms. */
const CHEER = 700;

/** How often the demo throws its uppercut, in ms. */
export const DEMO_EVERY = 5_000;
/** When the demo's first uppercut starts, in ms after the booth opens, so the first second has one. */
export const DEMO_FIRST = 400;
/** Uppercuts in one bout, after which the ice block shatters and a new one hangs in its place. */
export const BOUT = 4;

/** The hero and the wrestler at one moment of the move, in screen pixels. */
export interface Pose {
  /** Whether the hero is in the air with the fist up. */
  rising: boolean;
  /** How far down the hero crouches, from 0 to 1. */
  crouch: number;
  /** How high the hero has leapt. */
  lift: number;
  /** How far the hero has moved towards the wrestler. */
  forward: number;
  /** How far the hit's sparks have flown, from 0 to 1, while they fly. */
  spark?: number | undefined;
  /** How high the wrestler hops to cheer, from 0 to 1. */
  cheer: number;
}

/** The pose `since` ms into an uppercut, or the hero and the wrestler at rest with none. */
export function poseAt(since: number | undefined): Pose {
  const rest: Pose = { rising: false, crouch: 0, lift: 0, forward: 0, cheer: 0 };
  if (since === undefined || since < 0) return rest;
  const air = (since - WIND_UP) / (RISE + DROP);
  const arc = air > 0 && air < 1 ? Math.sin(Math.PI * air) : 0;
  const hop = (since - CONTACT) / CHEER;
  return {
    rising: since >= WIND_UP && since < WIND_UP + RISE,
    crouch: since < WIND_UP ? since / WIND_UP : 0,
    lift: arc * 6,
    forward: arc * 2,
    spark: since >= CONTACT && since < CONTACT + SPARK ? (since - CONTACT) / SPARK : undefined,
    cheer: hop >= 0 && hop < 1 ? Math.sin(Math.PI * hop) : 0,
  };
}

/** How long ago the demo's latest uppercut started at `time`, or undefined before the first. */
export function demoSince(time: number): number | undefined {
  if (time < DEMO_FIRST) return undefined;
  return (time - DEMO_FIRST) % DEMO_EVERY;
}

/** How many uppercuts of the demo's current bout of four have landed by `time`. */
export function demoHits(time: number): number {
  const since = demoSince(time);
  if (since === undefined) return 0;
  const move = Math.floor((time - DEMO_FIRST) / DEMO_EVERY) % BOUT;
  return move + (since >= CONTACT ? 1 : 0);
}
