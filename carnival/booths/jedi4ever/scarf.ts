/**
 * The robin's scarf: a tiny red scarf knotted round its neck, whose tail
 * flutters out behind it as it hops. It droops while the robin stands, streams
 * out straighter in the air, and ripples all the while, from the robin's own
 * clock, so it moves without any state of its own.
 */
import { colors, polygon, type Ctx } from './brushes';
import type { Robin } from './robin';

/** How many joints the scarf's tail bends at: enough for a ripple, few enough to stay tiny. */
const JOINTS = 5;
/** Ripples a second, quick like a scarf in the wind. */
const FLUTTER = 3;
/** The robin's height of hop, as a share of the square, matching `robinAt`. */
const HOP_HEIGHT = 0.035;

/** The robin's unit, the same one `drawRobin` builds the bird from. */
function unit(size: number) {
  return size * 0.012;
}

/** How far through its hop the robin is, from 0 on the ground to 1 at the top. */
function airborne(robin: Robin, size: number) {
  return robin.lift / (HOP_HEIGHT * size);
}

/** Where the scarf is knotted: at the robin's neck, between its breast and its head. */
export function scarfKnot(robin: Robin, size: number): [number, number] {
  const u = unit(size);
  const body = robin.y - robin.lift - u * 1.7;
  return [robin.x + robin.heading * u * 0.7, body - u * 0.5];
}

/**
 * The scarf's tail, from the knot out behind the robin: longer and flatter
 * while it is in the air, hanging lower on the ground, and rippling more
 * towards its free end.
 */
export function scarfTail(robin: Robin, size: number): [number, number][] {
  const u = unit(size);
  const air = airborne(robin, size);
  const [knotX, knotY] = scarfKnot(robin, size);
  const length = u * (3 + air * 1.2);
  const droop = u * (0.9 - air * 0.7);
  return Array.from({ length: JOINTS + 1 }, (_, joint): [number, number] => {
    const along = joint / JOINTS;
    const wave = Math.sin((robin.seconds * FLUTTER - along) * Math.PI * 2) * along * u * 0.35;
    return [knotX - robin.heading * along * length, knotY + along * droop + wave];
  });
}

/** The tail, drawn behind the robin's body: a ribbon narrowing to its end, and a pale fringe. */
export function drawScarfTail(ctx: Ctx, size: number, robin: Robin) {
  const u = unit(size);
  const tail = scarfTail(robin, size);
  const half = (index: number) => u * (0.3 - (index / JOINTS) * 0.12);
  const top = tail.map(([x, y], index): [number, number] => [x, y - half(index)]);
  const bottom = tail.map(([x, y], index): [number, number] => [x, y + half(index)]);
  polygon(ctx, [...top, ...bottom.reverse()], colors.berry);
  const end = tail.at(-1);
  if (!end) return;
  const [endX, endY] = end;
  const back = -robin.heading * u * 0.18;
  polygon(
    ctx,
    [
      [endX, endY - half(JOINTS)],
      [endX + back, endY - half(JOINTS)],
      [endX + back, endY + half(JOINTS)],
      [endX, endY + half(JOINTS)],
    ],
    colors.snowLit,
  );
}

/**
 * The knot, drawn over the chin before the beak and the eye: a shadow below to
 * the right, the red band, and a lit top edge, so it reads apart from the breast.
 */
export function drawScarfKnot(ctx: Ctx, size: number, robin: Robin) {
  const u = unit(size);
  const [knotX, knotY] = scarfKnot(robin, size);
  ctx.fillStyle = colors.cocoa;
  ctx.beginPath();
  ctx.ellipse(
    knotX + u * 0.08,
    knotY + u * 0.12,
    u * 0.55,
    u * 0.3,
    robin.heading * 0.3,
    0,
    Math.PI * 2,
  );
  ctx.fill();
  ctx.fillStyle = colors.berry;
  ctx.beginPath();
  ctx.ellipse(knotX, knotY, u * 0.55, u * 0.3, robin.heading * 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = colors.snowLit;
  ctx.beginPath();
  ctx.ellipse(
    knotX - u * 0.1,
    knotY - u * 0.2,
    u * 0.32,
    u * 0.07,
    robin.heading * 0.3,
    0,
    Math.PI * 2,
  );
  ctx.fill();
}
