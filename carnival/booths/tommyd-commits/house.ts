/**
 * The picture house itself: its dark walls with lamps, the gilded frame round
 * the screen, the velvet curtains tied back to either side and the stage's
 * lip beneath. The screen sits inside `SCREEN`, which `film.ts` fills.
 */
import { glow } from '../../../src/northpole/diorama';
import { theme } from '../../../src/northpole/theme';
import { blob, type Ctx } from './brushes';

const { colors } = theme;

/** Where the silver screen is, in the drawing's 0 to 100 units. */
export const SCREEN = { x: 23, y: 26, w: 54, h: 33 };

/** The walls, the lamps on them and the floor's warm pool below the screen. */
export function walls(ctx: Ctx, time: number): void {
  ctx.fillStyle = colors.night;
  ctx.fillRect(0, 0, 100, 100);
  // The left wall catches the upper-left light, the right one stays in shade.
  ctx.fillStyle = colors.dusk;
  ctx.globalAlpha = 0.55;
  ctx.fillRect(0, 0, 17, 70);
  ctx.globalAlpha = 0.3;
  ctx.fillRect(83, 0, 17, 70);
  ctx.globalAlpha = 1;
  // Wood wainscot under the lamps.
  ctx.fillStyle = colors.cocoa;
  ctx.fillRect(0, 56, 17, 14);
  ctx.fillRect(83, 56, 17, 14);
  ctx.fillStyle = colors.wood;
  ctx.fillRect(0, 56, 17, 1);
  ctx.fillRect(83, 56, 17, 1);
  for (const [x, phase] of [
    [8.5, 0],
    [91.5, 1.7],
  ] as const) {
    const breathe = 0.75 + 0.15 * Math.sin(time / 1_900 + phase);
    glow(ctx, x, 44, 6, breathe * 0.7);
    ctx.fillStyle = colors.gold;
    ctx.beginPath();
    ctx.moveTo(x - 2.2, 46);
    ctx.lineTo(x + 2.2, 46);
    ctx.lineTo(x + 1.2, 42);
    ctx.lineTo(x - 1.2, 42);
    ctx.fill();
    ctx.fillStyle = colors.lantern;
    blob(ctx, x, 42, 1.6, 1);
  }
}

/** The gilded frame round the screen and the stage's lip below it. */
export function proscenium(ctx: Ctx): void {
  const { x, y, w, h } = SCREEN;
  ctx.fillStyle = colors.cocoa;
  ctx.fillRect(x - 5, y - 5, w + 10, h + 9);
  ctx.fillStyle = colors.gold;
  ctx.fillRect(x - 3, y - 3, w + 6, h + 5);
  // The frame's lit top and left, its shaded right.
  ctx.fillStyle = colors.glow;
  ctx.fillRect(x - 3, y - 3, w + 6, 0.8);
  ctx.fillRect(x - 3, y - 3, 0.8, h + 5);
  ctx.fillStyle = colors.gingerbread;
  ctx.fillRect(x + w + 2.2, y - 3, 0.8, h + 5);
  ctx.fillStyle = colors.ink;
  ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
  // The stage: its boards on top, its front in shadow.
  ctx.fillStyle = colors.wood;
  ctx.fillRect(x - 8, y + h + 2, w + 16, 3);
  ctx.fillStyle = colors.cocoa;
  ctx.fillRect(x - 8, y + h + 5, w + 16, 4);
  ctx.fillStyle = colors.shadow;
  ctx.globalAlpha = 0.5;
  ctx.fillRect(x - 8, y + h + 5, w + 16, 1);
  ctx.globalAlpha = 1;
}

/** One curtain, gathered to a tie-back: `side` is -1 for the left and 1 for the right. */
function curtain(ctx: Ctx, side: -1 | 1, time: number): void {
  const { x, y, w, h } = SCREEN;
  const sway = Math.sin(time / 2_600 + side) * 0.8;
  const outer = side < 0 ? x - 7 : x + w + 7;
  const inner = side < 0 ? x + 4 + sway : x + w - 4 + sway;
  const tie = y + h * 0.62;
  const waist = side < 0 ? x - 2 : x + w + 2;
  const foot = y + h + 3;
  ctx.fillStyle = colors.berry;
  ctx.beginPath();
  ctx.moveTo(outer, y - 4);
  ctx.lineTo(inner, y - 4);
  ctx.quadraticCurveTo(inner, tie - 6, waist, tie);
  ctx.quadraticCurveTo(waist - side * 2, foot - 4, waist + side * 1.5 + sway, foot);
  ctx.lineTo(outer, foot);
  ctx.closePath();
  ctx.fill();
  // The folds: darker valleys between the velvet's ridges.
  ctx.strokeStyle = colors.shadow;
  ctx.lineWidth = 0.9;
  ctx.globalAlpha = 0.45;
  for (let fold = 1; fold < 4; fold++) {
    const f = fold / 4;
    const top = outer + (inner - outer) * f;
    const bottom = outer + (waist + side * 1.5 - outer) * f;
    ctx.beginPath();
    ctx.moveTo(top, y - 3);
    ctx.quadraticCurveTo(top + side * 1.5, tie - 3, outer + (waist - outer) * f, tie);
    ctx.lineTo(bottom + sway * f, foot);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // The gold tie-back rope and its tassel.
  ctx.fillStyle = colors.gold;
  ctx.fillRect(Math.min(outer, waist) - 0.5, tie - 0.8, Math.abs(outer - waist) + 1, 1.6);
  blob(ctx, waist, tie + 1.8, 0.9, 1.6);
}

/** Both curtains and the scalloped valance over the screen, its fringe catching the light. */
export function curtains(ctx: Ctx, time: number): void {
  curtain(ctx, -1, time);
  curtain(ctx, 1, time);
  const { x, y, w } = SCREEN;
  ctx.fillStyle = colors.berry;
  ctx.fillRect(x - 7, y - 5, w + 14, 3);
  const swags = 6;
  const span = (w + 14) / swags;
  for (let n = 0; n < swags; n++) {
    const cx = x - 7 + span * (n + 0.5);
    ctx.fillStyle = colors.berry;
    blob(ctx, cx, y - 2, span / 2, 2.2);
    ctx.fillStyle = colors.gold;
    ctx.fillRect(cx - span / 2 + 0.6, y - 0.2, span - 1.2, 0.6);
  }
}
