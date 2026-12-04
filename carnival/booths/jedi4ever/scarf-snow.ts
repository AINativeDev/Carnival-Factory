/**
 * Snow on the robin's scarf: between hops a few small flakes drift down and
 * settle on its tail, ride along as it ripples, and the next hop shakes them
 * off to tumble down to the rim and melt away. It is worked out from the
 * robin's own clock, hop by hop, so it keeps no state and never touches the run.
 */
import { chance } from './game';
import { circle, colors, type Ctx } from './brushes';
import { AIRBORNE, HOP, robinAt } from './robin';
import { scarfTail } from './scarf';

/** A flake on the scarf or falling off it: where it is, how big, and how much of it shows. */
export interface ScarfFlake {
  x: number;
  y: number;
  r: number;
  alpha: number;
  falling: boolean;
}

/** Seconds a flake takes to drift down onto the scarf. */
const DRIFT = 0.12;
/** Seconds a shaken flake takes to tumble down and melt; shorter than a hop, so one hop's flakes are gone by the next. */
const FALL = 0.45;
/** How strongly a shaken flake falls, in robin units a second squared. */
const GRAVITY = 50;

/** The robin's unit, the same one `drawRobin` builds the bird from. */
function unit(size: number) {
  return size * 0.012;
}

/** One flake to settle in a hop: when, into the hop, it lands, which joint of the tail it sits on, and its size. */
interface Settling {
  at: number;
  joint: number;
  r: number;
  drift: number;
}

/** The two or three flakes that settle during hop `hop`, the same every time that hop comes round. */
function settlingIn(hop: number): Settling[] {
  const count = chance(hop, 1) < 0.5 ? 2 : 3;
  const earliest = HOP * AIRBORNE * 0.5;
  return Array.from({ length: count }, (_, k) => ({
    at: earliest + (HOP * 0.92 - earliest) * chance(hop, 10 + k),
    joint: 2 + Math.floor(chance(hop, 20 + k) * 4),
    r: 0.2 + chance(hop, 30 + k) * 0.1,
    drift: chance(hop, 40 + k) - 0.5,
  }));
}

/** Where a flake sits on the scarf: on top of the ribbon at its joint. */
function seat(tail: [number, number][], flake: Settling, u: number): [number, number] {
  const [x, y] = tail.at(flake.joint) ?? [0, 0];
  return [x, y - u * 0.32];
}

/**
 * The flakes on and falling off the robin's scarf `seconds` into the visit:
 * this hop's, drifting down and settling, and the last hop's, shaken off at
 * this hop's take-off. None while the robin is out of sight.
 */
export function scarfSnow(size: number, seconds: number): ScarfFlake[] {
  const robin = robinAt(size, seconds);
  if (!robin) return [];
  const u = unit(size);
  const hop = Math.floor(robin.seconds / HOP);
  const local = robin.seconds - hop * HOP;
  const tail = scarfTail(robin, size);
  const flakes: ScarfFlake[] = [];
  for (const flake of settlingIn(hop)) {
    const left = flake.at - local;
    if (left > DRIFT) continue;
    const coming = Math.max(0, left / DRIFT);
    const [x, y] = seat(tail, flake, u);
    flakes.push({
      x: x + coming * flake.drift * u,
      y: y - coming * u * 1.5,
      r: flake.r * u,
      alpha: 1 - coming,
      falling: false,
    });
  }
  const takeoff = robinAt(size, seconds - local);
  if (hop === 0 || !takeoff) return flakes;
  const shaken = scarfTail(takeoff, size);
  for (const flake of settlingIn(hop - 1)) {
    const [x, y] = seat(shaken, flake, u);
    const fallen = y - u * 2 * local + (GRAVITY * u * local * local) / 2;
    flakes.push({
      x: x + (flake.drift - takeoff.heading * 0.6) * u * 3 * local,
      y: Math.min(takeoff.y, fallen),
      r: flake.r * u,
      alpha: Math.max(0, 1 - local / FALL),
      falling: true,
    });
  }
  return flakes;
}

/** Each flake that still shows: a dot of snow with a warm glint of the dusk on its upper left. */
export function drawScarfSnow(ctx: Ctx, flakes: readonly ScarfFlake[]) {
  for (const flake of flakes) {
    if (flake.alpha <= 0) continue;
    ctx.globalAlpha = flake.alpha;
    ctx.fillStyle = colors.snow;
    circle(ctx, flake.x, flake.y, flake.r);
    ctx.fillStyle = colors.snowLit;
    circle(ctx, flake.x - flake.r * 0.35, flake.y - flake.r * 0.35, flake.r * 0.45);
  }
  ctx.globalAlpha = 1;
}
