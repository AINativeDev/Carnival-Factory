/**
 * The toffee apples on the cart's counter: where each one sits as the cart
 * bobs and puffs, which spell it holds, and which one a finger is on. Plain
 * functions, so the game and the drawing agree on every apple.
 */
import { iso, type Point } from '../../../src/northpole/diorama';
import { CART, type CartPlace } from './hops';

/** How many apples stand on the counter. */
export const APPLES = 5;
/** How high the counter top is above the snow. */
export const COUNTER = 10;
/** How far from an apple's middle a tap still picks it, in the drawing's 100 units. */
export const REACH = 4.6;

/** The feel-good spells the apples hold, short enough to read as they rise. */
export const SPELLS: readonly string[] = [
  'Everyone stop and party!',
  'Giggles for all!',
  'Toasty toes!',
  'Snow-angel time!',
  'Jingle in your step!',
  'Hugs all round!',
  'Cocoa never cools!',
  'Dance like a snowflake!',
  'Sunshine mood!',
  'Kindness times three!',
];

/** The spell apple `apple` holds once `eaten` apples have grown and gone from its place. */
export function spellFor(apple: number, eaten: number): string {
  return SPELLS[(apple * 3 + eaten * 7) % SPELLS.length] ?? 'Magic!';
}

/** How much bigger than its footprint the cart is drawn, so it fills the scene as its hero. */
export const HERO = 1.2;

/** How big the cart is drawn at `place`: its hero size, shrunk by its puff. */
export function cartScale(place: CartPlace): number {
  return place.scale * HERO;
}

/** The middle of the cart's footprint on the snow, the point it shrinks into when it puffs. */
export function cartMiddle(place: CartPlace): Point {
  return iso(place.spot.gx + CART.w / 2, place.spot.gy + CART.d / 2);
}

/** Where `point` on the cart is drawn at the cart's hero size and its puff. */
export function onCart(place: CartPlace, point: Point): Point {
  const middle = cartMiddle(place);
  const scale = cartScale(place);
  return {
    x: middle.x + (point.x - middle.x) * scale,
    y: middle.y + (point.y - middle.y) * scale,
  };
}

/** Where each apple is at `time`: in a row along the counter's front, each bobbing to its own beat. */
export function applePoints(place: CartPlace, time: number): Point[] {
  return Array.from({ length: APPLES }, (_, n) => {
    const at = iso(place.spot.gx + 2.2 + n * 3.4, place.spot.gy + CART.d - 2.2, COUNTER + 2.6);
    return onCart(place, { x: at.x, y: at.y - Math.sin(time / 520 + n * 1.3) * 0.6 });
  });
}

/** The apple nearest `point`, if one is within reach. */
export function appleUnder(points: readonly Point[], point: Point): number | undefined {
  let nearest: number | undefined;
  let best = REACH;
  points.forEach((p, n) => {
    const away = Math.hypot(p.x - point.x, p.y - point.y);
    if (away <= best) {
      nearest = n;
      best = away;
    }
  });
  return nearest;
}
