/**
 * The penguins' bathtubs, as plain functions of the game's clock: each sets
 * out on the open water, wanders in along its lane towards the floes,
 * and either bumps into them, lost, or, once the light has found it for long
 * enough, turns and paddles straight for the dock.
 */
import { iso, type Point } from '../../../src/northpole/diorama';
import { clamp, DOCK } from './harbour';
import { alongBeam, groundOf, type Lane, laneFor, type Spot } from './lanes';

/** One penguin in its tin bathtub. */
export interface Boat {
  /** Which way it wanders, and its scarf. */
  seed: number;
  /** When it set out, on the game's clock. */
  born: number;
  /** How long the light has been on it, in ms; it fades four times as fast in the dark. */
  light: number;
  /** Where and when it spotted the dock and turned for home, or null while it wanders. */
  turned: (Spot & { at: number }) | null;
}

/** How long a bathtub wanders in the dark before it reaches the floes, in ms. */
export const WANDER = 13_000;

/** How long the light must stay on a bathtub for its penguin to spot the dock, in ms. */
export const SPOT_TIME = 1_000;

/** How fast a penguin paddles home, in ground units a second. */
const HOME_SPEED = 7;

/** A steady number from 0 to 1 for `seed`, so each bathtub keeps its own way. */
export function scatter(seed: number): number {
  const wave = Math.sin(seed * 12.9898) * 43_758.5453;
  return wave - Math.floor(wave);
}

/** How long a new bathtub takes to sail in from the open sea, in ms: the light can't reach it before. */
export const SAIL_IN = 1_800;

/** The lane bathtub `seed` sails in. */
export const laneOf = (seed: number): Lane => laneFor(scatter(seed));

/** Where a bathtub sets out: the back of its lane, out on the open water. */
export function setOut(seed: number): Spot {
  const lane = laneOf(seed);
  return groundOf(alongBeam(lane.aim, lane.near));
}

/** How far a bathtub has sailed in from the open sea at `clock`, from 0 to 1. */
export function sailedIn(boat: Boat, clock: number): number {
  return clamp((clock - boat.born) / SAIL_IN, 0, 1);
}

/** The floes a bathtub drifts into if nobody lights its way: the front of its lane. */
export function floesFor(seed: number): Spot {
  const lane = laneOf(seed);
  return groundOf(alongBeam(lane.aim, lane.far));
}

/** A new bathtub setting out at `born`. */
export function newBoat(seed: number, born: number): Boat {
  return { seed, born, light: 0, turned: null };
}

/** How far a wandering bathtub sways off its lane, either way, in radians from the lamp. */
export const SWAY = 0.06;

/**
 * Where a wandering bathtub is at `clock`: along its lane from the open
 * water at the back towards the floes at the front, swaying a little off it.
 */
export function wanderAt(boat: Boat, clock: number): Spot {
  const lane = laneOf(boat.seed);
  const along = clamp((clock - boat.born) / WANDER, 0, 1);
  const sway = SWAY * Math.min(1, 4 * along, 4 - 4 * along) * Math.sin(clock / 900 + boat.seed);
  return groundOf(alongBeam(lane.aim + sway, lane.near + (lane.far - lane.near) * along));
}

/** How long a bathtub that turned at `from` takes to paddle to the dock, in ms. */
export function tripHome(from: Spot): number {
  return (Math.hypot(DOCK.gx - from.gx, DOCK.gy - from.gy) / HOME_SPEED) * 1_000;
}

/** Where a bathtub is at `clock`, wandering or paddling home. */
export function boatAt(boat: Boat, clock: number): Spot {
  const { turned } = boat;
  if (!turned) return wanderAt(boat, clock);
  const along = clamp((clock - turned.at) / tripHome(turned), 0, 1);
  return {
    gx: turned.gx + (DOCK.gx - turned.gx) * along,
    gy: turned.gy + (DOCK.gy - turned.gy) * along,
  };
}

/** A bathtub on screen, in the square's units, at `clock`. */
export function onScreen(boat: Boat, clock: number): Point {
  const spot = boatAt(boat, clock);
  return iso(spot.gx, spot.gy);
}

/**
 * When a bathtub's course ends: tied up at the dock once it turned for home,
 * or in the floes if it never did. A step judges each bathtub at this time,
 * not at the step's end, so what happens first counts first.
 */
export function fateAt(boat: Boat): number {
  return boat.turned ? boat.turned.at + tripHome(boat.turned) : boat.born + WANDER;
}

/** Whether a bathtub that turned for home has tied up at the dock by `clock`. */
export function arrived(boat: Boat, clock: number): boolean {
  return boat.turned !== null && clock >= fateAt(boat);
}

/** Whether a bathtub left in the dark has wandered into the floes by `clock`. */
export function strayed(boat: Boat, clock: number): boolean {
  return boat.turned === null && clock >= fateAt(boat);
}

/**
 * The bathtub after `ms` more with the light on it or not, once it has sailed
 * in: turned for home when it has had enough, at the moment it had, so long
 * as that came before it reached the floes.
 */
export function lightUp(boat: Boat, lit: boolean, ms: number, clock: number): Boat {
  if (boat.turned) return boat;
  const light =
    lit && sailedIn(boat, clock) === 1 ? boat.light + ms : Math.max(0, boat.light - 4 * ms);
  const at = clock - (light - SPOT_TIME);
  if (light < SPOT_TIME || at > fateAt(boat)) return { ...boat, light };
  return { ...boat, light, turned: { ...wanderAt(boat, at), at } };
}
