/**
 * The elf's long-handled ladle: where it is between the rum barrel and the
 * sugarloaf, how far it tips to pour and dips into the barrel. On its own the
 * elf pours every twelve seconds; in a game the ladle swings back and forth
 * over the kettle, a little faster for each sugarloaf, until a tap pours it.
 */
import { POUR, type Pour } from './pour';

/** How often the elf pours on its own, in ms. */
export const AUTO = 12_000;
/** How far into a burning pour the first frame of a visit is, in ms, so the flame is lit at once. */
export const LEAD = 1_500;
/** How long the ladle takes to swing in from the barrel over the kettle, in ms. */
export const APPROACH = 400;
/** How long it takes back to the barrel after a pour, in ms. */
const RETURN = 600;
/** How long one dip into the barrel takes, in ms. */
const DIP = 1_600;
/** How long the first sugarloaf's swing takes there and back, in ms, and how much quicker each next one is. */
const SWING = 3_200;
const QUICKER = 0.82;

/**
 * Where the ladle is: `over` 0 by the barrel and 1 over the kettle, `offset`
 * across the kettle from the sugarloaf (-1 to 1), `tilt` as it pours and `dip`
 * as it goes down into the rum, both 0 to 1.
 */
export interface Ladle {
  over: number;
  offset: number;
  tilt: number;
  dip: number;
}

/** The elf's latest pour on its own by `time`: a good one, right over the sugarloaf. */
export function autoPour(time: number): Pour {
  return { at: Math.floor((time + LEAD) / AUTO) * AUTO - LEAD, quality: 'good', offset: 0 };
}

/** How long the ladle's swing over sugarloaf `loaf` (0 for the first) takes, there and back. */
export function swingPeriod(loaf: number): number {
  return SWING * QUICKER ** loaf;
}

/** Where the swinging ladle is across the kettle at `time`, having started at one side at `from`. */
export function swingOffset(from: number, loaf: number, time: number): number {
  return Math.cos((2 * Math.PI * (time - from)) / swingPeriod(loaf));
}

/**
 * The ladle at `time`, after the `last` pour, ready again at `ready`, where it
 * then stands `swing` from the sugarloaf: tipping, going back to the barrel,
 * dipping just before it is ready, then swinging in over the kettle.
 */
export function ladleAt(last: Pour | undefined, ready: number, swing: number, time: number): Ladle {
  if (time >= ready)
    return { over: Math.min(1, (time - ready) / APPROACH), offset: swing, tilt: 0, dip: 0 };
  const resting = { over: 0, offset: 0, tilt: 0, dip: 0 };
  if (!last) return resting;
  const e = time - last.at;
  if (e < POUR)
    return { over: 1, offset: last.offset, tilt: Math.sin((Math.PI * e) / POUR), dip: 0 };
  if (e < POUR + RETURN) return { ...resting, over: 1 - (e - POUR) / RETURN, offset: last.offset };
  const from = Math.max(last.at + POUR + RETURN, ready - DIP);
  const dip = (time - from) / (ready - from);
  return { ...resting, dip: dip > 0 ? Math.sin(Math.PI * dip) : 0 };
}

/** The ladle at `time` while the elf pours on its own. */
export function autoLadle(time: number): Ladle {
  const pour = autoPour(time);
  return ladleAt(pour, pour.at + AUTO - APPROACH, 0, time);
}
