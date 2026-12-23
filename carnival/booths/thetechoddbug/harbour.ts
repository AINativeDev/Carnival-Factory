/**
 * The harbour's fixed places and its light, as plain functions: where the
 * lighthouse, its lamp and the dock stand, which way the beam points when
 * nobody steers it, how fast it turns towards the pointer, and whether the beam
 * or a flare lights a spot on the water. Everything is in the square's 0 to 100
 * units, the ones `scene` draws in.
 */
import { iso, type Point } from '../../../src/northpole/diorama';

/** The lighthouse's iceberg, on the slab by its left corner. */
export const LIGHTHOUSE = { gx: -15, gy: 14 };

/** How high the great lamp stands above the water. */
export const LAMP_HEIGHT = 38;

/** The great lamp on screen, where the beam starts. */
export const LAMP: Point = iso(LIGHTHOUSE.gx, LIGHTHOUSE.gy, LAMP_HEIGHT);

/** The dock's mooring by the right corner, where a penguin who spots it paddles. */
export const DOCK = { gx: 13, gy: -12 };

/** How far the beam reaches across the water. */
export const BEAM_REACH = 82;

/** Half the beam's width, in radians. */
export const BEAM_HALF = 0.09;

/** The beam's lowest and highest aim: it only ever sweeps the harbour, never the sky. */
export const AIM_RANGE = { low: 0.12, high: 1.5 };

/** How fast the keeper can turn the lamp, in radians a second. */
const TURN = 2.4;

/** How far a flare lights round it, and for how long, in ms. */
export const FLARE = { radius: 15, life: 2_600, cooldown: 4_000 };

/** A flare fired at a spot on the water at `at`, on the game's clock. */
export interface Flare {
  x: number;
  y: number;
  at: number;
}

/** `value` kept between `low` and `high`. */
export const clamp = (value: number, low: number, high: number) =>
  Math.min(high, Math.max(low, value));

/** The beam's slow sweep over the water while nobody steers it, at `time`. */
export function idleAim(time: number): number {
  return 0.78 + 0.34 * Math.sin(time / 2_600);
}

/** The aim that points the beam at `spot`, kept to the harbour. */
export function aimAt(spot: Point): number {
  return clamp(Math.atan2(spot.y - LAMP.y, spot.x - LAMP.x), AIM_RANGE.low, AIM_RANGE.high);
}

/** The aim one step on: turned towards `target`, no faster than `TURN`. */
export function turnToward(aim: number, target: number, seconds: number): number {
  const most = TURN * seconds;
  return aim + clamp(target - aim, -most, most);
}

/** Whether the beam, at `aim`, lights `spot`: inside its reach and its width, a bathtub's breadth kinder. */
export function inBeam(aim: number, spot: Point): boolean {
  const reach = Math.hypot(spot.x - LAMP.x, spot.y - LAMP.y);
  if (reach > BEAM_REACH || reach < 4) return false;
  const off = Math.abs(Math.atan2(spot.y - LAMP.y, spot.x - LAMP.x) - aim);
  return off < BEAM_HALF + 2.5 / reach;
}

/** Whether `flare` still burns at `clock`, and lights `spot`. */
export function inFlare(flare: Flare | null, spot: Point, clock: number): boolean {
  if (!flare || clock - flare.at >= FLARE.life) return false;
  return Math.hypot(spot.x - flare.x, spot.y - flare.y) < FLARE.radius;
}

/** Whether a new flare may fire at `clock`: the last one's cooldown is over. */
export function flareReady(flare: Flare | null, clock: number): boolean {
  return !flare || clock - flare.at >= FLARE.cooldown;
}
