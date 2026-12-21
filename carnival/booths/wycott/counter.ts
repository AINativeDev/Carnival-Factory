/**
 * The serving counter in front of the chalet, with its snow trim, gingerbread
 * hearts and lights, the copper pot of hot milk on it, the crate of painted
 * mugs to take home on the snow; and the plain shapes the rest of the booth
 * builds with.
 */
import { box, drum, iso, type Point, stringLights } from '../../../src/northpole/diorama';
import { signFont, theme } from '../../../src/northpole/theme';
import { COUNTER, POT } from './layout';
import { drawMug } from './mugs';

const { colors } = theme;

/** Fills the closed shape through `points`. */
export function fillShape(ctx: CanvasRenderingContext2D, points: readonly Point[], colour: string) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  points.forEach((p, n) => {
    if (n) ctx.lineTo(p.x, p.y);
    else ctx.moveTo(p.x, p.y);
  });
  ctx.closePath();
  ctx.fill();
}

/** A little gingerbread heart, as hangs on every market stall, at (x, y), `s` wide. */
export function heart(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  s: number,
  colour: string,
) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.45);
  ctx.bezierCurveTo(x - s * 0.7, y - s * 0.05, x - s * 0.35, y - s * 0.6, x, y - s * 0.2);
  ctx.bezierCurveTo(x + s * 0.35, y - s * 0.6, x + s * 0.7, y - s * 0.05, x, y + s * 0.45);
  ctx.fill();
}

/** The counter, with a snow trim, gingerbread hearts and lights along its edge. */
export function drawCounter(ctx: CanvasRenderingContext2D, time: number) {
  const { gx, gy, w, d, h } = COUNTER;
  box(ctx, gx, gy, w, d, h, colors.gingerbread, colors.berry, colors.cocoa);
  const front = gy + d;
  fillShape(
    ctx,
    [iso(gx, front, h), iso(gx + w, front, h), iso(gx + w, front, h - 1), iso(gx, front, h - 1)],
    colors.snow,
  );
  for (let n = 0; n < 5; n++) {
    const p = iso(gx + 4 + n * 6.5, front, 4.5);
    heart(ctx, p.x, p.y, 3.4, colors.gingerbread);
    heart(ctx, p.x, p.y + 0.2, 1.8, colors.berry);
  }
  const bulbs = Array.from({ length: 11 }, (_, n) =>
    iso(gx + 1 + n * 3.1, front, h - 1.6 - (n % 2) * 0.6),
  );
  stringLights(ctx, bulbs, [colors.gold, colors.mint, colors.lantern], time);
}

/** The copper pot of hot milk on the counter, with its ladle. */
export function drawPot(ctx: CanvasRenderingContext2D) {
  drum(ctx, POT.x, POT.y, 3.6, 4.5, [colors.gingerbread, colors.wood], 3, 0.4, colors.cream);
  ctx.strokeStyle = colors.wood;
  ctx.lineWidth = 0.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(POT.x + 0.5, POT.y - 4.8);
  ctx.lineTo(POT.x + 3, POT.y - 9);
  ctx.stroke();
}

/** A crate on the snow with painted mugs to take home, and a little tag saying so. */
export function drawTakeHome(ctx: CanvasRenderingContext2D) {
  const corner = iso(3, 16);
  ctx.fillStyle = colors.shadow;
  ctx.globalAlpha = 0.25;
  ctx.beginPath();
  ctx.ellipse(corner.x + 2, corner.y + 6, 9, 3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  box(ctx, 3, 16, 9, 5, 3.5, colors.gingerbread, colors.wood, colors.cocoa);
  [0, 1, 2].forEach((n) => {
    drawMug(ctx, iso(5 + n * 2.8, 18.5, 3.5), (n + 1) % 4, 0.75, 0, false);
  });
  const tag = iso(12, 21, 2);
  ctx.fillStyle = colors.cream;
  ctx.beginPath();
  ctx.roundRect(tag.x - 1, tag.y - 2, 13, 4, 1);
  ctx.fill();
  ctx.save();
  ctx.translate(tag.x + 5.5, tag.y);
  ctx.scale(0.1, 0.1);
  ctx.font = signFont('rounded', 18);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = colors.cocoa;
  ctx.fillText('to take home', 0, 0, 120);
  ctx.restore();
}
