/**
 * The gallery itself, drawn in the diorama's dusk light from the upper left:
 * the snow in front, the back wall the targets ride across with its rails and
 * high wire, then the candy-striped posts, the scalloped awning and the sign
 * with its ring of slowly chasing bulbs, and the counter the cork gun rests on.
 */
import { glow } from '../../../src/northpole/diorama';
import { theme } from '../../../src/northpole/theme';
import { blob, type Ctx, lettering, panel } from './brushes';
import { LANES, LEFT, PRESENT, RIGHT } from './targets';

const { colors } = theme;

/** The sign over the awning. */
export const SIGN = 'SHOOTING GALLERY';
/** Where the back wall ends and the counter's top begins. */
export const COUNTER = 73;
/** How many bulbs ring the sign. */
const BULBS = 22;

/** How bright bulb `n` of the sign's ring is at `time`: a slow chase that never goes dark. */
export function bulbBrightness(n: number, time: number): number {
  return 0.6 + 0.4 * Math.max(0, Math.sin(time / 520 - n * 0.7));
}

/** The snow the visitor stands on, warmest at the back left. */
export function ground(ctx: Ctx): void {
  const snow = ctx.createLinearGradient(0, 84, 100, 100);
  snow.addColorStop(0, colors.snowLit);
  snow.addColorStop(1, colors.snowShade);
  ctx.fillStyle = snow;
  ctx.fillRect(0, 84, 100, 16);
}

/** The back wall: dark planks lit warm from above, the three rails and the high wire. */
export function backWall(ctx: Ctx, time: number): void {
  const wall = ctx.createLinearGradient(LEFT, 0, RIGHT, 0);
  wall.addColorStop(0, colors.surface);
  wall.addColorStop(1, colors.night);
  ctx.fillStyle = wall;
  ctx.fillRect(LEFT, 18, RIGHT - LEFT, COUNTER - 18);
  ctx.fillStyle = colors.night;
  ctx.globalAlpha = 0.35;
  for (let x = LEFT + 6; x < RIGHT; x += 7) ctx.fillRect(x, 18, 0.4, COUNTER - 18);
  ctx.globalAlpha = 1;
  glow(ctx, 40, 30, 36, 0.55 + 0.05 * Math.sin(time / 900));
  for (const lane of LANES) {
    const top = lane.y + lane.r + (lane.kind === 'bullseye' ? 5 : 0.5);
    ctx.fillStyle = colors.gingerbread;
    ctx.fillRect(LEFT, top, RIGHT - LEFT, 1);
    ctx.fillStyle = colors.cocoa;
    ctx.fillRect(LEFT, top + 1, RIGHT - LEFT, 1.4);
  }
  ctx.strokeStyle = colors.muted;
  ctx.lineWidth = 0.3;
  ctx.beginPath();
  ctx.moveTo(LEFT, PRESENT.y - 6);
  ctx.lineTo(RIGHT, PRESENT.y - 6);
  ctx.stroke();
}

/** A candy-striped post from x to x + 7, with its inner side lit or shaded. */
function post(ctx: Ctx, x: number, innerLit: boolean): void {
  const inner = innerLit ? x - 1.5 : x + 7;
  ctx.fillStyle = innerLit ? colors.snowLit : colors.slabShade;
  ctx.fillRect(inner, 20, 1.5, 66);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, 14, 7, 72);
  ctx.clip();
  ctx.fillStyle = colors.snow;
  ctx.fillRect(x, 14, 7, 72);
  ctx.fillStyle = colors.berry;
  for (let y = 6; y < 92; y += 8) {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 7, y - 5);
    ctx.lineTo(x + 7, y - 1);
    ctx.lineTo(x, y + 4);
    ctx.fill();
  }
  // The right half of each post turns from the light.
  ctx.fillStyle = colors.shadow;
  ctx.globalAlpha = 0.3;
  ctx.fillRect(x + 4, 14, 3, 72);
  ctx.restore();
  ctx.globalAlpha = 1;
}

/** The striped awning with its scalloped edge and a cap of snow. */
function awning(ctx: Ctx): void {
  for (let n = 0; n < 12; n++) {
    const x = 3 + n * 7.83;
    ctx.fillStyle = n % 2 ? colors.snow : colors.berry;
    ctx.fillRect(x, 12, 7.9, 7);
    blob(ctx, x + 3.92, 19, 3.92, 2.6);
  }
  ctx.fillStyle = colors.shadow;
  ctx.globalAlpha = 0.25;
  ctx.fillRect(3, 12, 94, 2);
  ctx.globalAlpha = 1;
  ctx.fillStyle = colors.snowLit;
  panel(ctx, 2, 10.5, 96, 2.4, 1.2);
}

/** The sign over the awning, its name in gold and a ring of chasing bulbs round it. */
function sign(ctx: Ctx, time: number): void {
  ctx.fillStyle = colors.cocoa;
  panel(ctx, 19.5, 0.8, 62, 10.5, 2);
  ctx.fillStyle = colors.wood;
  panel(ctx, 19, 0.3, 61, 10, 2);
  ctx.fillStyle = colors.gold;
  lettering(ctx, SIGN, 49.5, 5.6, 5.4, 54, 'slab');
  for (let n = 0; n < BULBS; n++) {
    const along = n / BULBS;
    const top = n < BULBS / 2;
    const x = 21 + (top ? along * 2 : (along - 0.5) * 2) * 57;
    ctx.globalAlpha = bulbBrightness(n, time);
    ctx.fillStyle = colors.glow;
    blob(ctx, x, top ? 1.4 : 9.4, 0.6);
  }
  ctx.globalAlpha = 1;
}

/** The posts, the awning and the sign, which stand in front of the targets. */
export function frame(ctx: Ctx, time: number): void {
  post(ctx, 5, false);
  post(ctx, 88, true);
  awning(ctx);
  sign(ctx, time);
  for (const x of [8.5, 91.5]) {
    ctx.fillStyle = colors.ink;
    ctx.fillRect(x - 1.6, 22, 3.2, 0.8);
    ctx.fillStyle = colors.lantern;
    panel(ctx, x - 1.3, 22.8, 2.6, 3.4, 0.8);
    glow(ctx, x, 24.5, 8, 0.7 + 0.1 * Math.sin(time / 700 + x));
  }
}

/** The counter: a lit wooden top with snow along its edge, and a painted front for the scores. */
export function counter(ctx: Ctx): void {
  ctx.fillStyle = colors.shadow;
  ctx.globalAlpha = 0.3;
  ctx.fillRect(6, 87, 92, 3);
  ctx.globalAlpha = 1;
  ctx.fillStyle = colors.gingerbread;
  ctx.beginPath();
  ctx.moveTo(4, 77);
  ctx.lineTo(6, COUNTER);
  ctx.lineTo(98, COUNTER);
  ctx.lineTo(96, 77);
  ctx.fill();
  ctx.fillStyle = colors.cocoa;
  ctx.fillRect(4, 77, 92, 10);
  ctx.fillStyle = colors.wood;
  ctx.fillRect(96, 77, 2, 10);
  ctx.fillStyle = colors.gold;
  ctx.fillRect(4, 77, 92, 0.6);
  ctx.fillRect(4, 86.4, 92, 0.6);
  ctx.fillStyle = colors.snowLit;
  for (let x = 8; x < 96; x += 9) blob(ctx, x, COUNTER + 0.4, 2.6, 0.9);
}
