/**
 * The Christmas-market chalet the children serve from: plank walls, a warm
 * serving hatch with a shelf of painted mugs to take home, a striped awning,
 * and a snowy berry roof with icicles and string lights.
 */
import { box, glow, iso, stringLights } from '../../../src/northpole/diorama';
import { theme } from '../../../src/northpole/theme';
import { fillShape } from './counter';
import { CHALET } from './layout';

const { colors } = theme;

/** The serving hatch in the chalet's front wall, glowing warm, with its shelf of mugs. */
function hatch(ctx: CanvasRenderingContext2D, front: number, time: number) {
  const corners = [iso(-15, front, 6), iso(13, front, 6), iso(13, front, 23), iso(-15, front, 23)];
  fillShape(ctx, corners, colors.cocoa);
  ctx.save();
  ctx.beginPath();
  corners.forEach((p, n) => {
    if (n) ctx.lineTo(p.x, p.y);
    else ctx.moveTo(p.x, p.y);
  });
  ctx.clip();
  const lamp = iso(-1, front, 15);
  glow(ctx, lamp.x, lamp.y, 18, 0.9 + 0.1 * Math.sin(time / 1300));
  ctx.restore();
  // A shelf of painted mugs to take home, high in the hatch.
  ctx.strokeStyle = colors.wood;
  ctx.lineWidth = 0.6;
  ctx.beginPath();
  const from = iso(-14, front, 18);
  const to = iso(12, front, 18);
  ctx.moveTo(from.x, from.y);
  ctx.lineTo(to.x, to.y);
  ctx.stroke();
  const shelf = [colors.berry, colors.cream, colors.mint, colors.cream, colors.gold, colors.cream];
  for (let n = 0; n < 8; n++) {
    const p = iso(-12.5 + n * 3.3, front, 18);
    ctx.fillStyle = shelf[n % shelf.length] ?? colors.cream;
    ctx.fillRect(p.x - 0.8, p.y - 2, 1.6, 2);
  }
}

/** The propped-up awning over the hatch, in berry and snow stripes. */
function awning(ctx: CanvasRenderingContext2D, front: number) {
  for (let n = 0; n < 10; n++) {
    const a = -16 + n * 3;
    const b = a + 3;
    fillShape(
      ctx,
      [iso(a, front, 24), iso(b, front, 24), iso(b, front + 4, 21), iso(a, front + 4, 21)],
      n % 2 ? colors.snow : colors.berry,
    );
  }
}

/** The roof: its gable end, its berry front slope under a cap of snow, and icicles on the eave. */
function roof(ctx: CanvasRenderingContext2D, time: number) {
  const { gx, gy, w, d, h } = CHALET;
  const right = gx + w;
  const ridge = gy + d / 2;
  fillShape(
    ctx,
    [iso(right, gy + d, h), iso(right, gy, h), iso(right, ridge, h + 10)],
    colors.wood,
  );
  ctx.strokeStyle = colors.cocoa;
  ctx.lineWidth = 0.5;
  ctx.beginPath();
  const peak = iso(right, ridge, h + 10);
  const foot = iso(right, ridge, h);
  ctx.moveTo(peak.x, peak.y);
  ctx.lineTo(foot.x, foot.y);
  ctx.stroke();
  // The back slope's edge, seen past the gable.
  fillShape(
    ctx,
    [
      iso(right + 2, ridge, h + 10),
      iso(right + 2, gy - 3, h),
      iso(right + 2, gy - 3, h - 1.2),
      iso(right + 2, ridge, h + 8.8),
    ],
    colors.cocoa,
  );
  const eave = gy + d + 3;
  fillShape(
    ctx,
    [
      iso(gx - 2, eave, h),
      iso(right + 2, eave, h),
      iso(right + 2, eave, h - 1.2),
      iso(gx - 2, eave, h - 1.2),
    ],
    colors.cocoa,
  );
  fillShape(
    ctx,
    [
      iso(gx - 2, eave, h),
      iso(right + 2, eave, h),
      iso(right + 2, ridge, h + 10),
      iso(gx - 2, ridge, h + 10),
    ],
    colors.berry,
  );
  // Snow lies thick near the ridge and thins in soft scallops.
  const snowLine = ridge + 4;
  fillShape(
    ctx,
    [
      iso(gx - 2, snowLine, h + 5),
      iso(right + 2, snowLine, h + 5),
      iso(right + 2, ridge, h + 10),
      iso(gx - 2, ridge, h + 10),
    ],
    colors.snowLit,
  );
  ctx.fillStyle = colors.snowLit;
  for (let n = 0; n < 13; n++) {
    const p = iso(gx - 0.5 + n * 3, snowLine, h + 5);
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, 1.8, 1.1, 0.45, 0, Math.PI);
    ctx.fill();
  }
  // Icicles along the eave, each swaying a little in the cold.
  ctx.fillStyle = colors.ice;
  for (let n = 0; n < 12; n++) {
    const p = iso(gx + n * 3.2, eave, h - 1.2);
    const long = 1.2 + ((n * 7) % 3) * 0.5 + Math.sin(time / 2000 + n) * 0.15;
    ctx.beginPath();
    ctx.moveTo(p.x - 0.4, p.y);
    ctx.lineTo(p.x + 0.4, p.y);
    ctx.lineTo(p.x, p.y + long);
    ctx.fill();
  }
  const bulbs = Array.from({ length: 13 }, (_, n) =>
    iso(gx - 1 + n * 3, eave, h - 2 - (n % 2) * 0.8),
  );
  stringLights(ctx, bulbs, [colors.gold, colors.berry, colors.mint, colors.lantern], time);
}

/** The chalet itself, from its walls to the lights on its eave. */
export function drawChalet(ctx: CanvasRenderingContext2D, time: number) {
  const { gx, gy, w, d, h } = CHALET;
  const front = gy + d;
  box(ctx, gx, gy, w, d, h, colors.wood, colors.gingerbread, colors.wood);
  // Planks along the front and the side.
  ctx.strokeStyle = colors.cocoa;
  ctx.globalAlpha = 0.35;
  ctx.lineWidth = 0.3;
  ctx.beginPath();
  for (let z = 3; z < h; z += 3.5) {
    const a = iso(gx, front, z);
    const b = iso(gx + w, front, z);
    const c = iso(gx + w, gy, z);
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.lineTo(c.x, c.y);
  }
  ctx.stroke();
  ctx.globalAlpha = 1;
  hatch(ctx, front, time);
  awning(ctx, front);
  roof(ctx, time);
}
