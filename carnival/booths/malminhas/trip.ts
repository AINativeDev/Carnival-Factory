/**
 * One fishing trip, as a timeline from `time`: the fisher steps out of the
 * igloo, walks to the lake, chisels a hole, casts and waits for a bite. Once
 * the line comes out, with a fish or without, they reel in, walk home and go
 * inside while the hole freezes shut, and the next trip begins. Only when the
 * line comes out is decided by the game (`fishing.ts`); everything else here
 * follows from the trip's start.
 */
import { DOOR, type Spot, STAND } from './layout';

/** How long the fisher takes to step out of the igloo and walk to the hole, in ms. */
export const OUT = 2_400;
/** How long chiselling the hole open takes, in ms. */
export const DIG = 2_200;
/** How long casting the line takes, in ms. */
export const CAST = 800;
/** When the line is in the water, in ms after the trip starts. */
export const FISH_FROM = OUT + DIG + CAST;
/** How long the bobber stays under while a fish bites, in ms. */
export const BITE = 850;
/** How many bites a trip has before the fish give up. */
export const BITES = 3;
/** How long reeling the line in takes, in ms. */
export const REEL = 1_400;
/** How long the walk home takes, in ms. */
export const HOME = 2_400;
/** How long the hole takes to freeze shut once the fisher is inside, in ms. */
export const FREEZE = 2_600;

/** One trip out to the hole and back. */
export interface Trip {
  /** Which trip of the visit this is: it picks when the fish bite. */
  number: number;
  /** The `time` the fisher started out of the door. */
  start: number;
  /** The `time` the line came out of the water, or null while it is still in. */
  endAt: number | null;
  /** Whether a fish came out on the line. */
  caught: boolean;
  /** Whether someone was there, so the fisher waits for their tap instead of fishing alone. */
  attended: boolean;
}

/** A part of the trip. */
export type Stage = 'out' | 'dig' | 'cast' | 'wait' | 'reel' | 'home' | 'inside';

/** A fresh trip, number `number`, starting out of the door at `start`. */
export function newTrip(number: number, start: number): Trip {
  return { number, start, endAt: null, caught: false, attended: false };
}

/** A number from 0 to 1, the same every time, for trip `number`'s bite `k`. */
export function jitter(number: number, k: number): number {
  const s = Math.sin(number * 12.9898 + k * 78.233 + 1.7) * 43_758.5453;
  return s - Math.floor(s);
}

/** When bite `k` of the trip starts: a little while after the cast, then every few seconds. */
export function biteAt(trip: Trip, k: number): number {
  return trip.start + FISH_FROM + 1_300 + k * 2_700 + jitter(trip.number, k) * 1_000;
}

/** The bite going on at `time`, as how far through it is from 0 to 1, or undefined between bites. */
function biteThrough(trip: Trip, time: number): number | undefined {
  if (trip.endAt !== null && time >= trip.endAt) return undefined;
  for (let k = 0; k < BITES; k++) {
    const since = time - biteAt(trip, k);
    if (since >= 0 && since < BITE) return since / BITE;
  }
  return undefined;
}

/** Whether a fish is biting at `time`, pulling the bobber under. */
export function biting(trip: Trip, time: number): boolean {
  return biteThrough(trip, time) !== undefined;
}

/** How far under the bobber is at `time`: 0 floating, 1 at the bottom of a bite. */
export function bobberDip(trip: Trip, time: number): number {
  const through = biteThrough(trip, time);
  return through === undefined ? 0 : Math.sin(Math.PI * through);
}

/** When the next trip starts, once this one's line is out; null while it is still in. */
export function nextStart(trip: Trip): number | null {
  return trip.endAt === null ? null : trip.endAt + REEL + HOME + FREEZE;
}

/** Which part of the trip it is at `time`, and how far through that part, from 0 to 1. */
export function stageOf(trip: Trip, time: number): { stage: Stage; k: number } {
  const t = time - trip.start;
  if (t < OUT) return { stage: 'out', k: Math.max(0, t) / OUT };
  if (t < OUT + DIG) return { stage: 'dig', k: (t - OUT) / DIG };
  if (t < FISH_FROM) return { stage: 'cast', k: (t - OUT - DIG) / CAST };
  if (trip.endAt === null || time < trip.endAt) return { stage: 'wait', k: 0 };
  const after = time - trip.endAt;
  if (after < REEL) return { stage: 'reel', k: after / REEL };
  if (after < REEL + HOME) return { stage: 'home', k: (after - REEL) / HOME };
  return { stage: 'inside', k: Math.min(1, (after - REEL - HOME) / FREEZE) };
}

/** A gentle start and stop between 0 and 1. */
export const ease = (k: number) => k * k * (3 - 2 * k);

/** How open the hole is at `time`: 0 frozen over, 1 open water. */
export function holeOpen(trip: Trip, time: number): number {
  const { stage, k } = stageOf(trip, time);
  if (stage === 'out') return 0;
  if (stage === 'dig') return ease(k);
  if (stage === 'inside') return 1 - k;
  return 1;
}

/** Where the fisher is at `time`, which way they face, and how far out of the doorway they are. */
export interface FisherSpot extends Spot {
  /** 1 facing right, towards the hole; -1 facing left, towards home. */
  facing: 1 | -1;
  walking: boolean;
  /** 0 still in the doorway's shadow, 1 all the way out of it. */
  emerging: number;
  inside: boolean;
}

/** The point `k` of the way from `a` to `b`. */
function between(a: Spot, b: Spot, k: number): Spot {
  return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k };
}

/** The share of a walk spent stepping through the doorway. */
const DOORWAY = 0.25;

/** Where the fisher is at `time`, from the door to the hole and back. */
export function fisherSpot(trip: Trip, time: number): FisherSpot {
  const { stage, k } = stageOf(trip, time);
  const still = { facing: 1 as const, walking: false, emerging: 1, inside: false };
  if (stage === 'out') {
    if (k < DOORWAY) return { ...DOOR, ...still, emerging: k / DOORWAY };
    return {
      ...between(DOOR, STAND, ease((k - DOORWAY) / (1 - DOORWAY))),
      ...still,
      walking: true,
    };
  }
  if (stage === 'home') {
    const back = { ...still, facing: -1 as const };
    if (k > 1 - DOORWAY) return { ...DOOR, ...back, emerging: (1 - k) / DOORWAY };
    return { ...between(STAND, DOOR, ease(k / (1 - DOORWAY))), ...back, walking: true };
  }
  if (stage === 'inside') return { ...DOOR, ...still, emerging: 0, inside: true };
  return { ...STAND, ...still };
}
