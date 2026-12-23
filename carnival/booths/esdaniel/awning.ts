/**
 * The top of the candy-cane cart, drawn over the apples on its counter: the
 * front posts, the striped awning with its scalloped edge, its string lights
 * and the sign with the booth's name.
 */
import { iso, stringLights } from '../../../src/northpole/diorama';
import { signFont, theme } from '../../../src/northpole/theme';
import { type Ctx, face, lettering, sparkle } from './brushes';
import { post, ROOF_BACK, ROOF_FRONT } from './cart';
import { CART, type GroundSpot } from './hops';

const { colors } = theme;

/** The awning: berry and snow stripes sloping towards the visitor, with a scalloped edge. */
function awning(ctx: Ctx, gx: number, gy: number) {
  const { w, d } = CART;
  const [x0, x1, y0, y1] = [gx - 1, gx + w + 1, gy - 1, gy + d + 1];
  const stripes = 8;
  for (let s = 0; s < stripes; s++) {
    const a = x0 + ((x1 - x0) * s) / stripes;
    const b = x0 + ((x1 - x0) * (s + 1)) / stripes;
    const colour = s % 2 ? colors.snow : colors.berry;
    face(ctx, colour, [
      iso(a, y0, ROOF_BACK),
      iso(b, y0, ROOF_BACK),
      iso(b, y1, ROOF_FRONT),
      iso(a, y1, ROOF_FRONT),
    ]);
    const left = iso(a, y1, ROOF_FRONT);
    const right = iso(b, y1, ROOF_FRONT);
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.moveTo(left.x, left.y);
    ctx.quadraticCurveTo((left.x + right.x) / 2, (left.y + right.y) / 2 + 2.6, right.x, right.y);
    ctx.fill();
  }
  face(
    ctx,
    colors.shadow,
    [
      iso(x1, y0, ROOF_BACK),
      iso(x1, y1, ROOF_FRONT),
      iso(x1, y1, ROOF_FRONT - 1.6),
      iso(x1, y0, ROOF_BACK - 1.6),
    ],
    0.5,
  );
}

/** The sign above the awning, with the booth's name in gold on cocoa. */
function sign(ctx: Ctx, gx: number, gy: number, time: number) {
  const top = iso(gx + CART.w / 2, gy - 1, ROOF_BACK);
  const y = top.y - 3;
  ctx.fillStyle = colors.cocoa;
  ctx.beginPath();
  ctx.roundRect(top.x - 19, y - 5, 38, 10, 2.5);
  ctx.fill();
  ctx.strokeStyle = colors.gold;
  ctx.lineWidth = 0.5;
  ctx.stroke();
  lettering(ctx, 'Magical', top.x, y - 2, 0.18, signFont('serif', 20, true, true), colors.glow);
  lettering(ctx, 'Toffee Apples', top.x, y + 2.2, 0.18, signFont('rounded', 21), colors.gold);
  sparkle(ctx, top.x - 17, y - 5, 1.6 + 0.4 * Math.sin(time / 700), colors.glow);
  sparkle(ctx, top.x + 17, y + 5, 1.6 + 0.4 * Math.sin(time / 700 + 2), colors.glow);
}

/** The front posts, the awning, its lights and the sign, drawn over the apples. */
export function cartTop(ctx: Ctx, spot: GroundSpot, time: number) {
  const { gx, gy } = spot;
  post(ctx, gx, gy + CART.d, ROOF_FRONT);
  post(ctx, gx + CART.w, gy + CART.d, ROOF_FRONT);
  awning(ctx, gx, gy);
  const bulbs = Array.from({ length: 9 }, (_, n) => {
    const p = iso(gx - 1 + (n * (CART.w + 2)) / 8, gy + CART.d + 1, ROOF_FRONT - 1.4);
    return { x: p.x, y: p.y + Math.sin((n / 8) * Math.PI) * 1.2 };
  });
  stringLights(ctx, bulbs, [colors.gold, colors.mint, colors.violet, colors.berry], time);
  sign(ctx, gx, gy, time);
}
