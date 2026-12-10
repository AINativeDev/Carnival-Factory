/**
 * One pour of rum over the sugarloaf, and everything that follows from it in
 * time: the ladle tipping, the blue-and-gold flame, the caramel drips that fall
 * into the punch with their ripples, the fresh sugarloaf and the queue's
 * "Prost!", or, for a miss, the splash on the gallery and the elf's shrug. All
 * of it is worked out from the pour and `time`, so the booth keeps only the pour.
 */

/** How well a pour landed: soaking the sugar, a little off, or beside it. */
export type Quality = 'good' | 'small' | 'miss';

/** A pour of rum at `at`, judged as `quality`, made with the ladle `offset` from the sugarloaf (-1 to 1). */
export interface Pour {
  at: number;
  quality: Quality;
  offset: number;
}

/** How long the ladle takes to tip and pour, in ms. */
export const POUR = 700;
/** How long a soaked sugarloaf's big flame burns, in ms; a small flame burns for less. */
export const BURN = 6_000;
const SMALL_BURN = 3_500;
/** How many caramel drips a soaked sugarloaf makes; a small flame makes fewer. */
const DRIPS = 9;
const SMALL_DRIPS = 4;
/** How long a drip falls from the sugarloaf to the punch, in ms. */
export const DRIP_FALL = 500;
/** How long a drip's ripple spreads, in ms. */
const RIPPLE = 900;
/** How long the queue raises its mugs once a fresh sugarloaf is set, in ms. */
export const PROST = 1_800;
/** How long a fresh sugarloaf takes to drop onto the rack, in ms. */
const SET = 400;
/** How long the elf shrugs after a miss, in ms. */
const SHRUG = 1_200;
/** How long the splash of a miss lasts, in ms. */
const SPLASH = 900;
/** The litres each drip adds to the chalkboard. */
export const LITRES = 200;
/** Sugarloaves in a round, one pour each. */
export const ROUND = 5;
/** The chalkboard's goal: a round of five perfect pours. */
export const GOAL = ROUND * DRIPS * LITRES;

/** How long a pour's flame burns, in ms: none for a miss. */
function burnOf(quality: Quality): number {
  if (quality === 'miss') return 0;
  return quality === 'good' ? BURN : SMALL_BURN;
}

/** How many caramel drips a pour makes: none for a miss. */
function dripsOf(quality: Quality): number {
  if (quality === 'miss') return 0;
  return quality === 'good' ? DRIPS : SMALL_DRIPS;
}

/** Within this much of the sugarloaf a pour soaks it; within `OFF`, it still catches a little. */
const SOAK = 0.18;
const OFF = 0.45;

/** How a pour made with the ladle `offset` from the sugarloaf lands. */
export function judge(offset: number): Quality {
  const off = Math.abs(offset);
  if (off <= SOAK) return 'good';
  return off <= OFF ? 'small' : 'miss';
}

/** How long, in ms, from a pour until the ladle is ready for the next one. */
export function pourLength(quality: Quality): number {
  return quality === 'miss' ? POUR + SHRUG : POUR + burnOf(quality) + PROST;
}

/** How far into its flame a pour is at `time`, in ms (negative before it catches). */
const burnt = (pour: Pour, time: number) => time - pour.at - POUR;

/** When each of a pour's caramel drips lands in the punch, spread through its burn. */
export function dripLandings(pour: Pour): number[] {
  const n = dripsOf(pour.quality);
  const burn = burnOf(pour.quality);
  return Array.from({ length: n }, (_, k) => pour.at + POUR + (burn * (k + 0.5)) / n + DRIP_FALL);
}

/** How many of a pour's drips have landed by `time`. */
export function dripsLanded(pour: Pour, time: number): number {
  return dripLandings(pour).filter((lands) => lands <= time).length;
}

/** The drips falling at `time`: which drip, and how far down it is from 0 to 1. */
export function dripsFalling(pour: Pour, time: number): { k: number; fall: number }[] {
  return dripLandings(pour)
    .map((lands, k) => ({ k, fall: 1 - (lands - time) / DRIP_FALL }))
    .filter(({ fall }) => fall >= 0 && fall < 1);
}

/** The ripples spreading at `time`: which drip made each, and how old it is from 0 to 1. */
export function ripples(pour: Pour, time: number): { k: number; age: number }[] {
  return dripLandings(pour)
    .map((lands, k) => ({ k, age: (time - lands) / RIPPLE }))
    .filter(({ age }) => age >= 0 && age < 1);
}

/** How strong the flame is at `time`, from 0 to 1: it grows and fades slowly, never flashing. */
export function flame(pour: Pour, time: number): number {
  const burn = burnOf(pour.quality);
  const e = burnt(pour, time);
  if (e < 0 || e > burn) return 0;
  const peak = pour.quality === 'good' ? 1 : 0.55;
  return Math.min(1, e / 500, (burn - e) / 800) * peak;
}

/**
 * The sugarloaf at `time`: how much of it is `left` as it melts, and how far a
 * fresh one still has to `drop` onto the rack (1 just set, 0 resting).
 */
export function sugarloaf(pour: Pour, time: number): { left: number; drop: number } {
  const burn = burnOf(pour.quality);
  const e = burnt(pour, time);
  if (pour.quality === 'miss' || e < 0) return { left: 1, drop: 0 };
  if (e <= burn) return { left: 1 - (0.7 * e) / burn, drop: 0 };
  return { left: 1, drop: Math.max(0, 1 - (e - burn) / SET) };
}

/** How far through the queue's "Prost!" it is at `time`, from 0 to 1, or undefined outside it. */
export function prost(pour: Pour, time: number): number | undefined {
  if (pour.quality === 'miss') return undefined;
  const since = burnt(pour, time) - burnOf(pour.quality);
  return since >= 0 && since < PROST ? since / PROST : undefined;
}

/** How far through a miss's splash it is at `time`, from 0 to 1, or undefined. */
export function splash(pour: Pour, time: number): number | undefined {
  const since = time - pour.at - POUR / 2;
  return pour.quality === 'miss' && since >= 0 && since < SPLASH ? since / SPLASH : undefined;
}

/** How far through the elf's shrug after a miss it is at `time`, from 0 to 1, or undefined. */
export function shrug(pour: Pour, time: number): number | undefined {
  const since = time - pour.at - POUR * 0.6;
  return pour.quality === 'miss' && since >= 0 && since < SHRUG ? since / SHRUG : undefined;
}
