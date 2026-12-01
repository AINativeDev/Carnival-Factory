/**
 * How The Factory's snow globe is shaken (issue #337): every 9 seconds it tips
 * back and forth on its base, a wobble that dies away, and the snow inside is
 * tossed up and drifts down, swirling at first, until it settles on the drift.
 * Someone close, the pointer over The Factory or the player at its door,
 * shakes it harder and every 3 seconds, as a click already goes inside. All of
 * it is plain functions of `time`, so nothing is stored between frames.
 */

/** How often the globe is shaken, how long it wobbles and how long its snow takes to fly up, in milliseconds. */
export const SHAKE = { every: 9_000, closeEvery: 3_000, wobble: 1_100, toss: 350 };

/** How many flakes are in the globe. */
export const FLAKES = 16;

/** Where the drift's top is, in globe radii below its middle: where the snow settles. */
export const DRIFT_TOP = 0.5;

/** How far the globe tips at most in a shake, in radians, and how much harder someone close shakes it. */
const TIP = 0.09;
const HARDER = 2;

/** How long since the globe was last shaken at `time`, and how long until the next shake. */
export function shakeAt(time: number, close: boolean) {
  const every = close ? SHAKE.closeEvery : SHAKE.every;
  return { age: time % every, every };
}

/** How far the globe leans on its base at `time`, in radians: a wobble of three swings, fading to still. */
export function globeTilt(time: number, close: boolean): number {
  const { age } = shakeAt(time, close);
  if (age >= SHAKE.wobble) return 0;
  const fade = 1 - age / SHAKE.wobble;
  const swing = Math.sin((age / SHAKE.wobble) * Math.PI * 6);
  return TIP * (close ? HARDER : 1) * fade * fade * swing;
}

/** A number from 0 to 1 that is always the same for flake `n` and what it's for, `k`. */
export function seeded(n: number, k: number) {
  const spread = Math.sin(n * 12.9898 + k * 78.233) * 43758.5453;
  return spread - Math.floor(spread);
}

/** Where a flake is, in globe radii from its middle: `x` across, `y` down. */
export interface Flake {
  x: number;
  y: number;
}

/**
 * How high a flake is at `age` since the shake, from 1 (as high as it was
 * tossed) to 0 (settled): up fast, then slowly down over `fall` milliseconds.
 */
export function flakeLift(age: number, fall: number) {
  if (age < SHAKE.toss) return Math.sin(((age / SHAKE.toss) * Math.PI) / 2);
  return Math.max(0, 1 - (age - SHAKE.toss) / fall);
}

/** Every flake in the globe at `time`: tossed up by the last shake, swirling and settling on the drift. */
export function snowFlakes(time: number, close: boolean): Flake[] {
  const { age, every } = shakeAt(time, close);
  return Array.from({ length: FLAKES }, (_, n) => {
    const rest = { x: (seeded(n, 1) * 2 - 1) * 0.6, y: DRIFT_TOP + seeded(n, 2) * 0.06 };
    const high = rest.y - 0.6 - seeded(n, 3) * 0.7;
    // Each flake lands before the next shake, some sooner than others.
    const fall = (every - SHAKE.toss) * (0.55 + seeded(n, 4) * 0.4);
    const lift = flakeLift(age, fall);
    const swirl = 0.3 * lift * lift * Math.sin(age / 500 + seeded(n, 5) * Math.PI * 2);
    return { x: rest.x + swirl, y: rest.y + (high - rest.y) * lift };
  });
}
