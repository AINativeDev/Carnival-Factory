/**
 * The little seventeenth-century German church the penguins sing before: a
 * cream nave under a dark roof with warm arched windows, and a tower with a
 * clock, a bell swinging on the beat and a baroque onion steeple (steeple.ts). The more
 * of the round is played in time, the more the belfry glows and the more
 * golden notes circle the steeple.
 */
import { box, glow, iso, type Point } from '../../../src/northpole/diorama';
import { theme } from '../../../src/northpole/theme';
import { drawSteeple } from './steeple';
import { beatPhase } from './tempo';

const { colors } = theme;

/** The nave along the back of the square, and the tower at its west end. */
const NAVE = { gx: -14, gy: -20, w: 20, d: 9, h: 13 };
const TOWER = { gx: -18, gy: -19, w: 7, d: 7, h: 26 };
/** The top of the tower, where the steeple starts. */
const TOP = iso(TOWER.gx + TOWER.w / 2, TOWER.gy + TOWER.d / 2, TOWER.h);

/** Traces a closed path through `points`. */
function trace(ctx: CanvasRenderingContext2D, points: readonly Point[]) {
  ctx.beginPath();
  for (const p of points) ctx.lineTo(p.x, p.y);
  ctx.closePath();
}

/** An arched opening on the wall facing front-left (the `gy` plane), `gx` its middle. */
function archFront(
  ctx: CanvasRenderingContext2D,
  gx: number,
  gy: number,
  z: number,
  w: number,
  h: number,
) {
  const a = iso(gx - w / 2, gy, z);
  const b = iso(gx + w / 2, gy, z);
  const c = iso(gx + w / 2, gy, z + h);
  const d = iso(gx - w / 2, gy, z + h);
  const peak = iso(gx, gy, z + h + w * 1.1);
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.lineTo(c.x, c.y);
  ctx.quadraticCurveTo(peak.x, peak.y, d.x, d.y);
  ctx.closePath();
}

/** The nave: its walls, its arched windows and its dark pitched roof with a dusting of snow. */
function nave(ctx: CanvasRenderingContext2D, time: number) {
  const { gx, gy, w, d, h } = NAVE;
  const ridge = gy + d / 2;
  const front = gy + d;
  box(ctx, gx, gy, w, d, h, colors.cream, colors.cream, colors.snowShade);
  for (const at of [-7, -2, 3]) {
    ctx.fillStyle = colors.lantern;
    archFront(ctx, at, front, 3.5, 2.2, 5);
    ctx.fill();
    const p = iso(at, front, 6);
    glow(ctx, p.x, p.y, 4, 0.6 + Math.sin(time / 1500 + at) * 0.15);
  }
  // The gable end, shaded, with a round window.
  ctx.fillStyle = colors.snowShade;
  trace(ctx, [iso(gx + w, front, h), iso(gx + w, gy, h), iso(gx + w, ridge, h + 7)]);
  ctx.fill();
  const rose = iso(gx + w, ridge, h + 2.5);
  ctx.fillStyle = colors.lantern;
  ctx.beginPath();
  ctx.ellipse(rose.x, rose.y, 1, 1.5, 0, 0, Math.PI * 2);
  ctx.fill();
  // The roof: its back slope, then its front slope catching the sun, a little snow on the eaves.
  ctx.fillStyle = colors.night;
  trace(ctx, [
    iso(gx, gy, h),
    iso(gx + w, gy, h),
    iso(gx + w, ridge, h + 7),
    iso(gx, ridge, h + 7),
  ]);
  ctx.fill();
  ctx.fillStyle = colors.surface;
  trace(ctx, [
    iso(gx, front, h),
    iso(gx + w, front, h),
    iso(gx + w, ridge, h + 7),
    iso(gx, ridge, h + 7),
  ]);
  ctx.fill();
  ctx.fillStyle = colors.snow;
  trace(ctx, [
    iso(gx, ridge, h + 7),
    iso(gx + w, ridge, h + 7),
    iso(gx + w, ridge + 0.8, h + 6.2),
    iso(gx, ridge + 0.8, h + 6.2),
  ]);
  ctx.fill();
}

/** The tower: its walls, the door, the gold clock and the belfry with its bell, glowing with `fill`. */
function tower(ctx: CanvasRenderingContext2D, time: number, fill: number) {
  const { gx, gy, w, d, h } = TOWER;
  const front = gy + d;
  const middle = gx + w / 2;
  box(ctx, gx, gy, w, d, h, colors.ink, colors.cream, colors.snowShade);
  ctx.fillStyle = colors.cocoa;
  archFront(ctx, middle, front, 0, 2.4, 3.5);
  ctx.fill();
  const clock = iso(middle, front, 13);
  ctx.fillStyle = colors.gold;
  ctx.beginPath();
  ctx.ellipse(clock.x, clock.y, 1.8, 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = colors.ink;
  ctx.lineWidth = 0.3;
  ctx.beginPath();
  ctx.moveTo(clock.x, clock.y);
  ctx.lineTo(clock.x, clock.y - 1.4);
  ctx.moveTo(clock.x, clock.y);
  ctx.lineTo(clock.x + 1, clock.y + 0.3);
  ctx.stroke();
  // The belfry: dark until the playing fills it with light, and the bell swinging on the beat.
  ctx.fillStyle = colors.ink;
  archFront(ctx, middle, front, 18, 3.5, 4);
  ctx.fill();
  ctx.fillStyle = colors.lantern;
  ctx.globalAlpha = 0.25 + fill * 0.75;
  archFront(ctx, middle, front, 18, 3.5, 4);
  ctx.fill();
  ctx.globalAlpha = 1;
  const hang = iso(middle, front, 22.5);
  const swing = Math.sin(beatPhase(time) * Math.PI * 2) * 0.35;
  ctx.save();
  ctx.translate(hang.x, hang.y);
  ctx.rotate(swing);
  ctx.fillStyle = colors.gold;
  ctx.beginPath();
  ctx.moveTo(-0.5, 0.4);
  ctx.quadraticCurveTo(-0.9, 2.2, -1.5, 2.8);
  ctx.lineTo(1.5, 2.8);
  ctx.quadraticCurveTo(0.9, 2.2, 0.5, 0.4);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  glow(ctx, hang.x, hang.y + 1.5, 4 + fill * 10, 0.3 + fill);
}

/** The whole church at `time`, its belfry and steeple glowing with `fill`, from 0 to 1. */
export function drawChurch(ctx: CanvasRenderingContext2D, time: number, fill: number) {
  const foot = iso(NAVE.gx + NAVE.w / 2, NAVE.gy + NAVE.d);
  ctx.fillStyle = colors.shadow;
  ctx.globalAlpha = 0.25;
  ctx.beginPath();
  ctx.ellipse(foot.x + 4, foot.y, 16, 4, 0.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  nave(ctx, time);
  tower(ctx, time, fill);
  drawSteeple(ctx, TOP, time, fill);
}
