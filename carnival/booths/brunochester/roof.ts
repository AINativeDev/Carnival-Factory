/**
 * The cart's roof and the booth's sign: a striped roof over the cart, string
 * lights along its edge, and on top a paper cup holding the three giant
 * churros that tell everyone what's sold here, swaying gently and leaning
 * towards the pointer.
 */
import { glow, iso, type Point, stringLights } from '../../../src/northpole/diorama';
import { theme } from '../../../src/northpole/theme';
import { CART } from './cart';
import { churro, type Ctx } from './churro';

const { colors } = theme;

/** How far the roof reaches past the cart's body on every side. */
const EAVE = 1.2;
/** How thick the roof is. */
const ROOF = 2;
/** Where the roof sits, on top of the cart's body. */
const ROOF_AT = CART.lift + CART.h;

/** Fills the path through `points`. */
function fillPath(ctx: Ctx, points: readonly Point[]) {
  ctx.beginPath();
  points.forEach((p, n) => {
    if (n) ctx.lineTo(p.x, p.y);
    else ctx.moveTo(p.x, p.y);
  });
  ctx.closePath();
  ctx.fill();
}

/** The striped roof over the cart, lit on its front and shaded on its side. */
export function roof(ctx: Ctx) {
  const x0 = CART.gx - EAVE;
  const x1 = CART.gx + CART.w + EAVE;
  const y0 = CART.gy - EAVE;
  const y1 = CART.gy + CART.d + EAVE;
  const top = ROOF_AT + ROOF;
  ctx.fillStyle = colors.berry;
  fillPath(ctx, [iso(x0, y1, ROOF_AT), iso(x1, y1, ROOF_AT), iso(x1, y1, top), iso(x0, y1, top)]);
  ctx.fillStyle = colors.cocoa;
  fillPath(ctx, [iso(x1, y1, ROOF_AT), iso(x1, y0, ROOF_AT), iso(x1, y0, top), iso(x1, y1, top)]);
  const stripes = 8;
  for (let n = 0; n < stripes; n++) {
    ctx.fillStyle = n % 2 ? colors.cream : colors.berry;
    const a = x0 + ((x1 - x0) * n) / stripes;
    const b = x0 + ((x1 - x0) * (n + 1)) / stripes;
    fillPath(ctx, [iso(a, y0, top), iso(b, y0, top), iso(b, y1, top), iso(a, y1, top)]);
  }
  // The light from the upper left warms the roof's back, and its far side falls into shade.
  ctx.fillStyle = colors.shadow;
  ctx.globalAlpha = 0.18;
  fillPath(ctx, [iso(x0, y0, top), iso(x1, y0, top), iso(x1, y1, top), iso(x0, y1, top)]);
  ctx.globalAlpha = 1;
}

/** The bulbs strung along the roof's front edge and down its side, sagging between hooks. */
export function roofLights(ctx: Ctx, time: number) {
  const x0 = CART.gx - EAVE;
  const x1 = CART.gx + CART.w + EAVE;
  const y1 = CART.gy + CART.d + EAVE;
  const y0 = CART.gy - EAVE;
  const points: Point[] = [];
  const along = 9;
  for (let n = 0; n <= along; n++) {
    const sag = n % 3 === 0 ? 0 : 0.9;
    points.push(iso(x0 + ((x1 - x0) * n) / along, y1, ROOF_AT - sag));
  }
  for (let n = 1; n <= 4; n++)
    points.push(iso(x1, y1 - ((y1 - y0) * n) / 4, ROOF_AT - (n % 2) * 0.8));
  stringLights(ctx, points, [colors.gold, colors.berry, colors.mint, colors.lantern], time);
}

/** The paper cup on the roof the giant churros stand in: its middle at the foot and its top. */
const CUP = {
  foot: iso(CART.gx + CART.w / 2, CART.gy + CART.d / 2, ROOF_AT + ROOF),
  tall: 7,
};

/** How far the churros lean towards the pointer at `x` across the drawing, in radians. */
export function leanTowards(x: number | undefined): number {
  if (x === undefined) return 0;
  return Math.max(-1, Math.min(1, (x - 50) / 40)) * 0.1;
}

/**
 * The three giant churros on the roof, fanned out of their cup and swaying
 * each to its own rhythm, glowing warmly behind, leaning towards `pointer`.
 */
export function giantChurros(ctx: Ctx, time: number, pointer: Point | undefined) {
  const { foot, tall } = CUP;
  const rim = { x: foot.x, y: foot.y - tall };
  glow(ctx, rim.x, rim.y - 12, 20, 0.8 + 0.15 * Math.sin(time / 1_500));
  const lean = leanTowards(pointer?.x);
  const fans = [-0.42, 0, 0.42];
  fans.forEach((fan, n) => {
    const a = fan + lean + Math.sin(time / (1_500 + n * 370) + n * 2) * 0.04;
    const length = n === 1 ? 32 : 27;
    const mid = {
      x: rim.x + Math.sin(a) * length * 0.42,
      y: rim.y + 3 - Math.cos(a) * length * 0.42,
    };
    const sparkle = 0.6 + 0.3 * Math.sin(time / 800 + n * 1.7);
    // Upright, the chocolate end on top: a churro lying flat turned a quarter round.
    churro(ctx, mid.x, mid.y, length, 5.2, a - Math.PI / 2, sparkle);
  });
  cup(ctx, foot, tall);
}

/** The striped paper cup round the churros' feet, lit on its left. */
function cup(ctx: Ctx, foot: Point, tall: number) {
  const top = 7.5;
  const bottom = 5.5;
  const rimY = foot.y - tall;
  const shape = [
    { x: foot.x - top, y: rimY },
    { x: foot.x + top, y: rimY },
    { x: foot.x + bottom, y: foot.y },
    { x: foot.x - bottom, y: foot.y },
  ];
  ctx.fillStyle = colors.cream;
  fillPath(ctx, shape);
  ctx.save();
  ctx.beginPath();
  shape.forEach((p, n) => {
    if (n) ctx.lineTo(p.x, p.y);
    else ctx.moveTo(p.x, p.y);
  });
  ctx.closePath();
  ctx.clip();
  ctx.fillStyle = colors.berry;
  for (let x = -top; x < top; x += 3.6)
    fillPath(ctx, [
      { x: foot.x + x, y: rimY },
      { x: foot.x + x + 1.6, y: rimY },
      { x: foot.x + x * 0.75 + 1.4, y: foot.y },
      { x: foot.x + x * 0.75, y: foot.y },
    ]);
  ctx.fillStyle = colors.shadow;
  ctx.globalAlpha = 0.3;
  ctx.fillRect(foot.x + 1.5, rimY, top, tall);
  ctx.restore();
  ctx.fillStyle = colors.snowLit;
  ctx.fillRect(foot.x - top - 0.3, rimY - 0.6, top * 2 + 0.6, 1.2);
}
