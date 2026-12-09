/**
 * A penguin of the oratorio in its baroque wig: a round dark body with a snowy
 * front, a gold beak that opens to sing, a lace jabot at the neck and a big
 * powdered wig of curls with a ribbon at the back. The conductor is drawn from
 * behind, so only the wig, its ribbon and the tails of its coat show.
 */
import { shadow } from '../../../src/northpole/diorama';
import { theme } from '../../../src/northpole/theme';
import { blob } from './sky';

const { colors } = theme;

/** How a penguin stands this frame: where its feet are, how tall it is, and what it is doing. */
export interface Pose {
  x: number;
  y: number;
  /** Its height, in the square's units. */
  h: number;
  /** How far it leans, in radians, swaying with the music. */
  sway: number;
  /** Where it looks, from -1 (left) to 1 (right). */
  look: number;
  /** How wide its beak is open, from 0 to 1. */
  sing: number;
}

/** Where a penguin's flippers end, so its instrument can sit in them. */
export interface Flippers {
  left: { x: number; y: number };
  right: { x: number; y: number };
}

/** The powdered wig: a crown of curls over the head and three rolls down each side. */
function wig(ctx: CanvasRenderingContext2D, r: number, fromBehind: boolean) {
  ctx.fillStyle = colors.snowShade;
  for (const side of [-1, 1]) {
    for (let n = 0; n < 3; n++)
      blob(ctx, side * r * 1.05, -r * 0.3 + n * r * 0.55, r * 0.42, r * 0.34);
  }
  ctx.fillStyle = colors.snowLit;
  blob(ctx, -r * 0.1, -r * 0.8, r * 1.1, r * 0.5);
  for (let n = 0; n < 3; n++) blob(ctx, -r * 1.1, -r * 0.35 + n * r * 0.55, r * 0.34, r * 0.27);
  ctx.fillStyle = colors.cloud;
  blob(ctx, r * 0.5, -r * 0.8, r * 0.45, r * 0.35);
  if (fromBehind) {
    ctx.fillStyle = colors.snowLit;
    blob(ctx, 0, r * 0.1, r * 0.9, r * 0.9);
    ctx.fillStyle = colors.berry;
    blob(ctx, -r * 0.35, r * 0.85, r * 0.3, r * 0.2);
    blob(ctx, r * 0.35, r * 0.85, r * 0.3, r * 0.2);
    ctx.fillStyle = colors.snowShade;
    blob(ctx, 0, r * 1.3, r * 0.22, r * 0.45);
  }
}

/** The face: two eyes looking along `look`, and the beak, open as wide as `sing`. */
function face(ctx: CanvasRenderingContext2D, r: number, look: number, sing: number) {
  for (const side of [-1, 1]) {
    ctx.fillStyle = colors.snow;
    blob(ctx, side * r * 0.38 + look * r * 0.15, -r * 0.05, r * 0.22, r * 0.24);
    ctx.fillStyle = colors.ink;
    blob(ctx, side * r * 0.38 + look * r * 0.27, -r * 0.03, r * 0.11, r * 0.13);
  }
  const bx = look * r * 0.35;
  const gape = sing * r * 0.35;
  ctx.fillStyle = colors.gold;
  ctx.beginPath();
  ctx.moveTo(bx - r * 0.25, r * 0.25);
  ctx.lineTo(bx + r * 0.25, r * 0.25);
  ctx.lineTo(bx + look * r * 0.2, r * 0.55 - gape * 0.4);
  ctx.closePath();
  ctx.fill();
  if (sing > 0.05) {
    ctx.fillStyle = colors.berry;
    blob(ctx, bx, r * 0.32 + gape * 0.3, r * 0.17, gape * 0.35);
  }
  ctx.fillStyle = colors.gingerbread;
  ctx.beginPath();
  ctx.moveTo(bx - r * 0.22, r * 0.3 + gape);
  ctx.lineTo(bx + r * 0.22, r * 0.3 + gape);
  ctx.lineTo(bx + look * r * 0.15, r * 0.48 + gape);
  ctx.closePath();
  ctx.fill();
}

/**
 * Draws a penguin in `pose`, facing out, or from behind for the conductor,
 * and gives back where its flippers are for the instrument it holds.
 */
export function drawPenguin(
  ctx: CanvasRenderingContext2D,
  pose: Pose,
  fromBehind = false,
): Flippers {
  const { x, y, h, sway } = pose;
  shadow(ctx, x, y, h * 0.8);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(sway);
  ctx.fillStyle = colors.gold;
  blob(ctx, -h * 0.12, -h * 0.02, h * 0.1, h * 0.04);
  blob(ctx, h * 0.12, -h * 0.02, h * 0.1, h * 0.04);
  ctx.fillStyle = colors.ink;
  blob(ctx, 0, -h * 0.34, h * 0.27, h * 0.33);
  if (fromBehind) {
    // The tails of a black coat, parted at the back.
    ctx.fillStyle = colors.night;
    ctx.beginPath();
    ctx.moveTo(-h * 0.2, -h * 0.35);
    ctx.lineTo(-h * 0.06, -h * 0.02);
    ctx.lineTo(0, -h * 0.25);
    ctx.lineTo(h * 0.06, -h * 0.02);
    ctx.lineTo(h * 0.2, -h * 0.35);
    ctx.fill();
  } else {
    ctx.fillStyle = colors.snow;
    blob(ctx, pose.look * h * 0.04, -h * 0.3, h * 0.18, h * 0.25);
    ctx.fillStyle = colors.snowShade;
    blob(ctx, h * 0.08 + pose.look * h * 0.04, -h * 0.26, h * 0.08, h * 0.18);
  }
  const r = h * 0.2;
  ctx.translate(0, -h * 0.76);
  ctx.fillStyle = colors.ink;
  blob(ctx, 0, 0, r, r);
  if (!fromBehind) {
    face(ctx, r, pose.look, pose.sing);
    // The lace jabot under the beak.
    ctx.fillStyle = colors.cream;
    ctx.beginPath();
    ctx.moveTo(-r * 0.45, r * 0.85);
    ctx.lineTo(r * 0.45, r * 0.85);
    ctx.lineTo(0, r * 1.6);
    ctx.closePath();
    ctx.fill();
  }
  wig(ctx, r, fromBehind);
  ctx.restore();
  // The flippers' ends, turned with the sway, in the square's own units.
  const at = (dx: number, dy: number) => ({
    x: x + dx * Math.cos(sway) - dy * Math.sin(sway),
    y: y + dx * Math.sin(sway) + dy * Math.cos(sway),
  });
  return { left: at(-h * 0.3, -h * 0.4), right: at(h * 0.3, -h * 0.4) };
}

/** A flipper from the penguin's shoulder on `side` out to `end`, where its instrument is held. */
export function drawFlipper(
  ctx: CanvasRenderingContext2D,
  pose: Pose,
  side: -1 | 1,
  end: { x: number; y: number },
) {
  const shoulder = { x: pose.x + side * pose.h * 0.22, y: pose.y - pose.h * 0.55 };
  ctx.strokeStyle = colors.ink;
  ctx.lineCap = 'round';
  ctx.lineWidth = pose.h * 0.1;
  ctx.beginPath();
  ctx.moveTo(shoulder.x, shoulder.y);
  ctx.lineTo(end.x, end.y);
  ctx.stroke();
}
