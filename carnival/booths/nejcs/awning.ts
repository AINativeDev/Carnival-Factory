/**
 * The stand's roof, as the request asked: a red and white striped canvas
 * sloping towards the visitor, with a scalloped edge that ripples in the
 * breeze, a string of slowly shimmering bulbs and the sign over it all.
 */
import { iso, stringLights } from '../../../src/northpole/diorama';
import { signFont, theme } from '../../../src/northpole/theme';
import { type Ctx, face, lettering, sparkle } from './brushes';
import { COUNTER, ROOF } from './stand';

const { colors } = theme;

/** The striped canvas, a little wider than the counter, with a scallop under every stripe. */
function canvas(ctx: Ctx, time: number) {
  const { gx, gy, w, d } = COUNTER;
  const [x0, x1, y0, y1] = [gx - 1.5, gx + w + 1.5, gy - 1.5, gy + d + 1.5];
  const stripes = 10;
  for (let s = 0; s < stripes; s++) {
    const a = x0 + ((x1 - x0) * s) / stripes;
    const b = x0 + ((x1 - x0) * (s + 1)) / stripes;
    const colour = s % 2 ? colors.snow : colors.berry;
    face(ctx, colour, [
      iso(a, y0, ROOF.back),
      iso(b, y0, ROOF.back),
      iso(b, y1, ROOF.front),
      iso(a, y1, ROOF.front),
    ]);
    const left = iso(a, y1, ROOF.front);
    const right = iso(b, y1, ROOF.front);
    const ripple = 2.4 + 0.4 * Math.sin(time / 600 + s);
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.moveTo(left.x, left.y);
    ctx.quadraticCurveTo((left.x + right.x) / 2, (left.y + right.y) / 2 + ripple, right.x, right.y);
    ctx.fill();
  }
  // The canvas's right end, in shade.
  face(
    ctx,
    colors.shadow,
    [
      iso(x1, y0, ROOF.back),
      iso(x1, y1, ROOF.front),
      iso(x1, y1, ROOF.front - 1.8),
      iso(x1, y0, ROOF.back - 1.8),
    ],
    0.55,
  );
  // Light from the upper left warms the canvas's back.
  face(
    ctx,
    colors.snowLit,
    [
      iso(x0, y0, ROOF.back),
      iso(x1, y0, ROOF.back),
      iso(x1, y0 + 3, ROOF.back - 1.2),
      iso(x0, y0 + 3, ROOF.back - 1.2),
    ],
    0.25,
  );
}

/** The sign over the roof: the booth's name in cream on cocoa, a sparkle of sugar at its corner. */
function sign(ctx: Ctx, time: number) {
  const top = iso(COUNTER.gx + COUNTER.w / 2, COUNTER.gy - 1.5, ROOF.back);
  const y = top.y - 4.5;
  ctx.fillStyle = colors.cocoa;
  ctx.beginPath();
  ctx.roundRect(top.x - 18, y - 4.5, 36, 9, 2.5);
  ctx.fill();
  ctx.strokeStyle = colors.gold;
  ctx.lineWidth = 0.5;
  ctx.stroke();
  lettering(ctx, 'Candy Apples', top.x, y + 0.2, 0.22, signFont('rounded', 24), colors.cream);
  sparkle(ctx, top.x + 15, y - 4.5, 1.3 + 0.4 * Math.sin(time / 800), colors.glow);
}

/** The roof, its lights and the sign, drawn over the counter. */
export function awning(ctx: Ctx, time: number) {
  canvas(ctx, time);
  const { gx, gy, w, d } = COUNTER;
  const bulbs = Array.from({ length: 11 }, (_, n) => {
    const p = iso(gx - 1.5 + (n * (w + 3)) / 10, gy + d + 1.5, ROOF.front - 1.2);
    return { x: p.x, y: p.y + 2.6 + Math.sin((n / 10) * Math.PI) * 1.2 };
  });
  stringLights(ctx, bulbs, [colors.gold, colors.berry, colors.mint, colors.lantern], time);
  sign(ctx, time);
}
