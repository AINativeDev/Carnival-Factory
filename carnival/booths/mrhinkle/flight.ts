/**
 * The rocket's flight, as plain functions of how long it is since liftoff:
 * the countdown lanterns lighting one by one, the climb out of the A, one loop
 * among the stars and the slow settle back onto the pad. Everything here is
 * worked out from time alone, so a late frame lands the rocket exactly where
 * it would have been.
 */
import type { Point } from '../../../src/northpole/diorama';

/** How long, in ms, the five lanterns take to light before an unhurried liftoff. */
export const COUNTDOWN = 2_500;
/** How long, in ms, the rocket climbs from the pad to the stars. */
export const ASCENT = 1_800;
/** How long, in ms, its one loop among the stars takes. */
export const LOOP = 2_600;
/** How long, in ms, it takes to settle back inside the A. */
export const DESCENT = 2_000;
/** The whole flight, liftoff to touchdown. */
export const FLIGHT = ASCENT + LOOP + DESCENT;
/** How long, in ms, it rests on the pad after landing before the next countdown. */
export const REST = 1_100;
/** One launch from the first lantern to the next first lantern: about ten seconds. */
export const CYCLE = COUNTDOWN + FLIGHT + REST;
/** How many countdown lanterns hang on the I. */
export const LANTERNS = 5;

/** Where the rocket's middle stands on the pad, inside the A. */
export const PAD: Point = { x: 44, y: 54 };
/** The height its middle climbs to before it loops. */
export const TOP = 26;
/** How far round its loop reaches. */
export const LOOP_RADIUS = 7;

/** Where the rocket is, which way it points (0 is straight up, turning clockwise) and how hard it burns, 0 to 1. */
export interface RocketPose extends Point {
  tilt: number;
  thrust: number;
}

/** The rocket `since` ms after liftoff; before liftoff and after touchdown it stands on the pad. */
export function rocketAt(since: number): RocketPose {
  if (since < 0 || since >= FLIGHT) return { ...PAD, tilt: 0, thrust: 0 };
  if (since < ASCENT) {
    const u = since / ASCENT;
    return { x: PAD.x, y: PAD.y + (TOP - PAD.y) * u * u, tilt: 0, thrust: 1 };
  }
  if (since < ASCENT + LOOP) {
    const turn = ((since - ASCENT) / LOOP) * Math.PI * 2;
    const angle = Math.PI + turn;
    return {
      x: PAD.x + LOOP_RADIUS + Math.cos(angle) * LOOP_RADIUS,
      y: TOP + Math.sin(angle) * LOOP_RADIUS,
      tilt: turn,
      thrust: 0.85,
    };
  }
  const u = (since - ASCENT - LOOP) / DESCENT;
  return { x: PAD.x, y: TOP + (PAD.y - TOP) * (1 - (1 - u) * (1 - u)), tilt: 0, thrust: 0.45 };
}

/** The point `back` units behind the rocket's middle, along the way its nozzle points. */
export function behind(pose: RocketPose, back: number): Point {
  return { x: pose.x - Math.sin(pose.tilt) * back, y: pose.y + Math.cos(pose.tilt) * back };
}

/** Whether the rocket is off the pad `since` ms after liftoff. */
export function flying(since: number): boolean {
  return since >= 0 && since < FLIGHT;
}

/**
 * How lit each countdown lantern is, from the top one down, `since` ms after
 * liftoff (negative before it): each fades up in turn through the countdown,
 * stays lit while the rocket climbs, and they all dim slowly once it loops.
 */
export function lanternsLit(since: number): number[] {
  const step = COUNTDOWN / LANTERNS;
  return Array.from({ length: LANTERNS }, (_, n) => {
    if (since >= ASCENT) return Math.max(0, 1 - (since - ASCENT) / 800);
    const lit = (since + COUNTDOWN - n * step) / 250;
    return Math.min(1, Math.max(0, lit));
  });
}

/** How much the crowd is cheering, 0 to 1: arms thrown up at liftoff and again at touchdown. */
export function cheer(since: number): number {
  const burst = (from: number, ms: number) =>
    since >= from && since < from + ms ? Math.sin(((since - from) / ms) * Math.PI) : 0;
  return Math.max(burst(0, 1_800), burst(FLIGHT, 1_400));
}

/** How far the little robot on the workbench has stood up, 0 to 1, `sinceLanding` ms after a touchdown. */
export function robotStanding(sinceLanding: number | undefined): number {
  if (sinceLanding === undefined || sinceLanding < 0 || sinceLanding > 3_200) return 0;
  return Math.min(1, sinceLanding / 400, (3_200 - sinceLanding) / 400);
}
