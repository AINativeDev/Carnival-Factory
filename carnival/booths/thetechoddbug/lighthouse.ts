/**
 * The lighthouse on its iceberg at the left of the harbour: a tall striped
 * tower, its gallery and lantern room with the great lamp turning inside, a
 * berry roof, and the three lanterns on the iceberg that show how many
 * bathtubs may still get lost.
 */
import { cone, drum, glow, iso, shadow } from '../../../src/northpole/diorama';
import { theme } from '../../../src/northpole/theme';
import { LAMP, LAMP_HEIGHT, LIGHTHOUSE } from './harbour';

const { colors } = theme;

/** The lighthouse's foot on its iceberg, on screen. */
const FOOT = iso(LIGHTHOUSE.gx, LIGHTHOUSE.gy, 2);

/** Where the gallery the keeper stands on is, on screen. */
export const GALLERY = { x: FOOT.x, y: FOOT.y - (LAMP_HEIGHT - 8) };

/** The iceberg the lighthouse stands on: a lit, craggy lump of ice in the water. */
function iceberg(ctx: CanvasRenderingContext2D) {
  const { x, y } = iso(LIGHTHOUSE.gx, LIGHTHOUSE.gy);
  shadow(ctx, x + 2, y + 3, 20);
  ctx.fillStyle = colors.ice;
  ctx.beginPath();
  ctx.moveTo(x - 10, y + 1);
  ctx.lineTo(x - 7, y - 3.5);
  ctx.lineTo(x - 2, y - 4.5);
  ctx.lineTo(x, y + 4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = colors.slabShade;
  ctx.beginPath();
  ctx.moveTo(x, y + 4);
  ctx.lineTo(x - 2, y - 4.5);
  ctx.lineTo(x + 5, y - 3.5);
  ctx.lineTo(x + 9, y + 1);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = colors.snowLit;
  ctx.beginPath();
  ctx.ellipse(x - 1, y - 3.6, 7.5, 2.6, 0, 0, Math.PI * 2);
  ctx.fill();
}

/** The tower in bands, narrowing as it rises: snow, with thin berry stripes. */
function tower(ctx: CanvasRenderingContext2D) {
  const bands = 6;
  const height = LAMP_HEIGHT - 10;
  for (let n = 0; n < bands; n++) {
    const z = (n / bands) * height;
    const rx = 4.2 - (n / bands) * 1.4;
    const colour = n % 2 ? colors.berry : colors.snow;
    drum(ctx, FOOT.x, FOOT.y - z, rx, height / bands, [colour], 1, 0, colors.snowShade);
  }
  // A little lit window halfway up.
  ctx.fillStyle = colors.lantern;
  ctx.fillRect(FOOT.x - 1.4, FOOT.y - height * 0.55, 1, 1.6);
}

/** The gallery, the lantern room with the great lamp turning inside, and the berry roof. */
function lanternRoom(ctx: CanvasRenderingContext2D, time: number) {
  const { x, y } = GALLERY;
  drum(ctx, x, y + 2, 4.6, 2, [colors.ink], 1, 0, colors.slabShade);
  ctx.fillStyle = colors.surface;
  ctx.fillRect(x - 2.6, y - 7, 5.2, 7);
  glow(ctx, LAMP.x, LAMP.y, 5, 1);
  // The lamp's lens turns slowly, its bright face sliding round.
  const turn = Math.sin(time / 500) * 1.6;
  ctx.fillStyle = colors.glow;
  ctx.beginPath();
  ctx.ellipse(LAMP.x + turn * 0.4, LAMP.y, 1.6 - Math.abs(turn) * 0.3, 2.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = colors.gold;
  ctx.beginPath();
  ctx.arc(LAMP.x, LAMP.y, 0.9, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = colors.ink;
  ctx.lineWidth = 0.4;
  for (const dx of [-2.6, 0, 2.6]) {
    ctx.beginPath();
    ctx.moveTo(x + dx, y);
    ctx.lineTo(x + dx, y - 7);
    ctx.stroke();
  }
  cone(ctx, x, y - 7, 3.6, 4.5, [colors.berry], 1, 0);
  ctx.fillStyle = colors.gold;
  ctx.beginPath();
  ctx.arc(x, y - 11.8, 0.6, 0, Math.PI * 2);
  ctx.fill();
}

/** The three lanterns on the iceberg: lit for each bathtub that may still get lost. */
function lanterns(ctx: CanvasRenderingContext2D, left: number, time: number) {
  for (let n = 0; n < 3; n++) {
    const x = FOOT.x - 7 + n * 3;
    const y = FOOT.y + 1.5 - n * 0.4;
    const lit = n < left;
    if (lit) glow(ctx, x, y - 1.2, 3, 0.8 + 0.2 * Math.sin(time / 1_100 + n));
    ctx.fillStyle = colors.ink;
    ctx.fillRect(x - 0.8, y - 2.6, 1.6, 0.5);
    ctx.fillStyle = lit ? colors.lantern : colors.slabShade;
    ctx.fillRect(x - 0.7, y - 2.1, 1.4, 1.8);
    ctx.fillStyle = colors.ink;
    ctx.fillRect(x - 0.8, y - 0.4, 1.6, 0.5);
  }
}

/** The whole lighthouse, with `left` lanterns still lit. The keeper is drawn on its gallery after. */
export function lighthouse(ctx: CanvasRenderingContext2D, time: number, left: number) {
  iceberg(ctx);
  tower(ctx);
  lanternRoom(ctx, time);
  lanterns(ctx, left, time);
}
