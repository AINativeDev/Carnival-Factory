/**
 * The bell on the robin's scarf: a tiny gold bell hung from the end of the
 * scarf's tail. Each hop kicks it back behind the robin, and it swings to and
 * fro, a little less each time, until it hangs still before the next hop.
 * The swing is worked out from the robin's own clock, so it keeps no state.
 */
import { circle, colors, polygon, type Ctx } from './brushes';
import { HOP, type Robin } from './robin';
import { scarfTail } from './scarf';

/** How far, in radians, a hop first throws the bell: a little, never a wild swing. */
const KICK = 0.5;
/** Swings a second, quick like a bell on a ribbon. */
const RATE = 3;
/** How fast the swing dies away, so the bell hangs still again before the next hop. */
const DAMPING = 6;

/** Where the bell is: the scarf end it hangs from, its middle, its size and its swing. */
export interface ScarfBell {
  hookX: number;
  hookY: number;
  x: number;
  y: number;
  radius: number;
  swing: number;
}

/** The robin's unit, the same one `drawRobin` builds the bird from. */
function unit(size: number) {
  return size * 0.012;
}

/**
 * How far the bell swings from straight down, in radians, positive towards
 * the right of the square. Each hop starts it again from hanging still,
 * kicked back behind the robin as it takes off.
 */
export function bellSwing(robin: Robin): number {
  const sinceHop = robin.seconds - Math.floor(robin.seconds / HOP) * HOP;
  const fading = Math.exp(-sinceHop * DAMPING);
  return -robin.heading * KICK * fading * Math.sin(sinceHop * RATE * Math.PI * 2);
}

/** The bell hanging from the end of the scarf's tail, swung by `bellSwing`. */
export function scarfBell(robin: Robin, size: number): ScarfBell {
  const u = unit(size);
  const [hookX, hookY] = scarfTail(robin, size).at(-1) ?? [robin.x, robin.y];
  const radius = u * 0.42;
  const swing = bellSwing(robin);
  const reach = u * 0.3 + radius;
  return {
    hookX,
    hookY,
    x: hookX + Math.sin(swing) * reach,
    y: hookY + Math.cos(swing) * reach,
    radius,
    swing,
  };
}

/**
 * The bell, drawn behind the robin's body with the scarf's tail: a thread to
 * the scarf, a gold dome flaring to its lip, shaded on its right and lit on
 * its upper left, and a dark clapper peeping out below.
 */
export function drawScarfBell(ctx: Ctx, size: number, robin: Robin) {
  const bell = scarfBell(robin, size);
  const r = bell.radius;
  const cos = Math.cos(bell.swing);
  const sin = Math.sin(bell.swing);
  // A point of the bell, `across` radii to its right and `down` radii below the scarf end, swung with it.
  const at = (across: number, down: number): [number, number] => [
    bell.hookX + (across * cos + down * sin) * r,
    bell.hookY + (down * cos - across * sin) * r,
  ];
  polygon(ctx, [at(-0.12, 0), at(0.12, 0), at(0.12, 0.5), at(-0.12, 0.5)], colors.cocoa);
  ctx.fillStyle = colors.cocoa;
  const [clapperX, clapperY] = at(0, 2.35);
  circle(ctx, clapperX, clapperY, r * 0.28);
  const rim = [at(0.45, 0.5), at(0.75, 1.7), at(1.05, 2.15)];
  polygon(ctx, [at(-0.45, 0.5), ...rim, at(-1.05, 2.15), at(-0.75, 1.7)], colors.gold);
  polygon(ctx, [at(0.2, 0.55), ...rim, at(0.45, 2.15)], colors.gingerbread);
  polygon(ctx, [at(-0.3, 0.65), at(-0.1, 0.65), at(-0.35, 1.6), at(-0.55, 1.6)], colors.glow);
}
