/**
 * Where the magic cart stands, and when it hops: the cart puffs away and pops
 * up on another spot of its own slab every few seconds, faster while a round
 * is on. Everything here comes from `time`, so the booth keeps only when the
 * hops began and from which spot.
 */

/** The cart's footprint on the slab, in the diorama's ground units: along gx, along gy. */
export const CART = { w: 18, d: 10 } as const;

/** A spot on the slab, the north corner of the cart's footprint. */
export interface GroundSpot {
  gx: number;
  gy: number;
}

/** The spots the cart pops up on: the middle, the left, the right, the back and the front. */
export const SPOTS: readonly GroundSpot[] = [
  { gx: -9, gy: -5 },
  { gx: -17, gy: 1 },
  { gx: 2, gy: -12 },
  { gx: -16, gy: -16 },
  { gx: -4, gy: 3 },
];

/** How long the cart takes to puff away, and again to pop back, in ms. */
export const PUFF = 380;
/** Below this size the cart is too far gone in its puff to tap. */
export const CATCHABLE = 0.6;

/** When the hops began, how often they come, and the spot the cart stood on then. */
export interface Hops {
  epoch: number;
  period: number;
  first: number;
}

/** Where the cart is at one moment: its spot, how many hops it has made, and its size in the puff. */
export interface CartPlace {
  spot: GroundSpot;
  index: number;
  hop: number;
  scale: number;
}

/**
 * The spot index after `hop` hops from spot `first`. Each hop moves on by 3
 * or 4 spots of 5, so the cart never pops up where it just was.
 */
export function spotAfter(first: number, hop: number): number {
  return (first + hop * 3 + Math.floor(hop / 4)) % SPOTS.length;
}

/** Where the cart is at `time`, shrinking into its puff at the end of each stay and growing out of it after a hop. */
export function cartAt(hops: Hops, time: number): CartPlace {
  const since = Math.max(0, time - hops.epoch);
  const hop = Math.floor(since / hops.period);
  const into = since - hop * hops.period;
  const index = spotAfter(hops.first, hop);
  const leaving = (hops.period - into) / PUFF;
  const arriving = hop > 0 ? into / PUFF : 1;
  const scale = Math.min(1, leaving, arriving);
  return { spot: SPOTS.at(index) ?? { gx: -9, gy: -5 }, index, hop, scale };
}

/** New hops every `period` ms from `time`, starting from wherever the cart stands then. */
export function hopsFrom(hops: Hops, time: number, period: number): Hops {
  return { epoch: time, period, first: cartAt(hops, time).index };
}
