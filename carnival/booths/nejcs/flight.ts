/**
 * A picked apple's trip, worked out from its age alone: up off the tree in an
 * arc, down into the pot of cinnamon glaze, back out coated and on a wooden
 * stick, and across to whoever it's for. Kept as plain numbers so the booth
 * keeps no state for it beyond when it was picked.
 */
import type { Point } from '../../../src/northpole/diorama';

/** The mouth of the glazing pot on the counter, where every apple is dipped. */
export const POT: Point = { x: 47, y: 57 };
/** When an apple lands in the pot, in ms after it was picked. */
export const FLOWN = 700;
/** When it has sunk into the glaze. */
export const DIPPED = 1_150;
/** When it has risen out, glazed and on its stick. */
export const RISEN = 1_600;
/** When it has been handed over, and the trip ends. */
export const PICK_LIFE = 2_200;

/** Where a picked apple is, how glazed it is from 0 to 1, and whether it has its stick yet. */
export interface Flight extends Point {
  glaze: number;
  stick: boolean;
}

/** Eases a fraction from 0 to 1 so a move starts and ends gently. */
function ease(t: number) {
  return t * t * (3 - 2 * t);
}

/** The point a fraction `t` of the way from `a` to `b`, lifted by `lift` in the middle. */
function arc(a: Point, b: Point, t: number, lift: number): Point {
  return {
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t - lift * 4 * t * (1 - t),
  };
}

/** Where an apple picked from `from` and bound for `to` is, `age` ms after it was picked, or undefined once its trip is over. */
export function flightAt(from: Point, to: Point, age: number): Flight | undefined {
  if (age < 0 || age >= PICK_LIFE) return undefined;
  if (age < FLOWN) {
    return { ...arc(from, POT, age / FLOWN, 14), glaze: 0, stick: false };
  }
  if (age < DIPPED) {
    const sink = Math.sin(((age - FLOWN) / (DIPPED - FLOWN)) * Math.PI);
    return { x: POT.x, y: POT.y + 2.5 * sink, glaze: 0, stick: false };
  }
  const out = { x: POT.x, y: POT.y - 7 };
  if (age < RISEN) {
    const t = ease((age - DIPPED) / (RISEN - DIPPED));
    return { ...arc(POT, out, t, 0), glaze: t, stick: true };
  }
  const t = ease((age - RISEN) / (PICK_LIFE - RISEN));
  return { ...arc(out, to, t, 6), glaze: 1, stick: true };
}
