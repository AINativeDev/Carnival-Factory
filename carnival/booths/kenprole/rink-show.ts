/**
 * The rink's rules: the skaters' loop round the ice, the fast figure-eight a
 * tap calls for, the tree brightening with it, and the little game of tapping
 * as the gold skater crosses the star on the ice. The booth keeps one `Rink`
 * between frames, its only memory, and every motion still comes from `time`.
 */
import type { SquarePointer } from '../../../src/northpole/square';

/** How long one lap of the rink takes, in ms. */
export const LAP = 9000;
/** How long a figure-eight lasts, in ms; taps while it goes only sparkle. */
export const SHOW = 2600;
/** How long the skaters take to swing into the figure-eight and back out, in ms. */
export const BLEND = 450;
/** How long the tree takes to brighten, and to settle again after the show, in ms. */
const RISE = 400;
const FADE = 1400;
/** With nobody there, the skaters put on a figure-eight this often, in ms. */
export const AUTO = 20_000;
/** Spins in one round of the game. */
export const TRIES = 5;
/** How many skaters there are; skater 0 is the gold one the game watches. */
export const SKATERS = 6;
/** Where on the loop the star on the ice is: the rink's front. */
const MARK = Math.PI / 4;
/** How near the star, in radians round the loop, the gold skater must be for a perfect spin. */
const WINDOW = 0.42;
/** The middle of the ice and the loop's radius, in the slab's units. */
export const RINK = { cx: 5, cy: 5, loop: 7.5 };

/** The last tap's place on the drawing, in 0 to 100 units, and when, for its sparkle. */
interface Spark {
  x: number;
  y: number;
  at: number;
}

/** All the booth remembers, for one visit. */
export interface Rink {
  /** When the figure-eight now going (or the last one) started. */
  showAt: number | null;
  /** How bright the tree was when that show started, so it rises from there. */
  flareFrom: number;
  tries: number;
  perfect: number;
  best: number;
  /** How the last judged spin went, and when. */
  verdict: { at: number; perfect: boolean } | null;
  spark: Spark | null;
  /** The `time` of the last frame. */
  last: number;
}

/** The rink at the start of a visit: skaters on their loop, a fresh round. */
export function newRink(): Rink {
  return {
    showAt: null,
    flareFrom: 0,
    tries: 0,
    perfect: 0,
    best: 0,
    verdict: null,
    spark: null,
    last: 0,
  };
}

const TURN = Math.PI * 2;
const ease = (k: number) => k * k * (3 - 2 * k);
const unit = (k: number) => Math.min(1, Math.max(0, k));

/** Where the gold skater is round the loop at `time`, in radians. */
export function leadAngle(time: number) {
  return ((time / LAP) * TURN) % TURN;
}

/** Whether the gold skater is over the star on the ice at `time`. */
export function onMark(time: number) {
  const apart = Math.abs(leadAngle(time) - MARK) % TURN;
  return Math.min(apart, TURN - apart) < WINDOW;
}

/** How far into the figure-eight the skaters are at `time`: 0 on the loop, 1 all the way in. */
export function showWeight(rink: Rink, time: number) {
  if (rink.showAt === null) return 0;
  const since = time - rink.showAt;
  if (since < 0 || since > SHOW) return 0;
  return ease(unit(Math.min(since, SHOW - since) / BLEND));
}

/** How much brighter the tree is at `time`, from 0 to 1: up with a show, slowly back down after. */
export function treeFlare(rink: Rink, time: number) {
  if (rink.showAt === null) return 0;
  const since = time - rink.showAt;
  if (since < 0) return 0;
  if (since <= SHOW) return rink.flareFrom + (1 - rink.flareFrom) * ease(unit(since / RISE));
  return 1 - ease(unit((since - SHOW) / FADE));
}

/** Where skater `n` is on the ice at `time`, in the slab's units, how far into a spin, and which way it faces. */
export function skaterAt(n: number, rink: Rink, time: number) {
  const offset = (n / SKATERS) * TURN;
  const angle = leadAngle(time) + offset;
  const loopX = RINK.cx + Math.cos(angle) * RINK.loop;
  const loopY = RINK.cy + Math.sin(angle) * RINK.loop;
  const spin = showWeight(rink, time);
  const since = rink.showAt === null ? 0 : time - rink.showAt;
  // A figure-eight lying across the screen: twice round in one show.
  const phase = (since / SHOW) * 2 * TURN + offset;
  const across = Math.sin(phase) * RINK.loop * 1.25;
  const deep = Math.sin(phase) * Math.cos(phase) * RINK.loop * 0.9;
  const eightX = RINK.cx + (across + deep) / Math.SQRT2;
  const eightY = RINK.cy + (deep - across) / Math.SQRT2;
  return {
    gx: loopX + (eightX - loopX) * spin,
    gy: loopY + (eightY - loopY) * spin,
    spin,
    facing: angle + Math.PI / 2 + spin * (since / 160),
  };
}

/** The rink after a tap at `time`: a figure-eight, judged unless the round was over. */
export function tapRink(rink: Rink, time: number): Rink {
  if (rink.showAt !== null && time - rink.showAt <= SHOW) return rink;
  const show = { ...rink, showAt: time, flareFrom: treeFlare(rink, time) };
  if (rink.tries >= TRIES) return { ...show, tries: 0, perfect: 0, verdict: null };
  const perfect = rink.perfect + (onMark(time) ? 1 : 0);
  return {
    ...show,
    tries: rink.tries + 1,
    perfect,
    best: Math.max(rink.best, perfect),
    verdict: { at: time, perfect: onMark(time) },
  };
}

/**
 * The rink one frame on, at `time`. This frame's presses make one tap, since a
 * figure-eight takes them all; with nobody there, the skaters spin on their own
 * every AUTO, a show nobody judges.
 */
export function advance(
  rink: Rink,
  time: number,
  pointer: SquarePointer | undefined,
  size: number,
): Rink {
  if (time < rink.last) return newRink();
  if (pointer && pointer.presses > 0) {
    const spark = { x: (pointer.x / size) * 100, y: (pointer.y / size) * 100, at: time };
    return { ...tapRink(rink, time), spark, last: time };
  }
  const quietSince = Math.max(rink.showAt ?? 0, rink.spark?.at ?? 0);
  if (!pointer && time - quietSince >= AUTO) {
    // Start on the beat of every AUTO since the quiet began, not on the frame that
    // noticed it, so a skipped or late frame never shifts the show, even right on a beat.
    const showAt = quietSince + Math.floor((time - quietSince) / AUTO) * AUTO;
    return { ...rink, showAt, flareFrom: treeFlare(rink, showAt), last: time };
  }
  return rink.last === time ? rink : { ...rink, last: time };
}
