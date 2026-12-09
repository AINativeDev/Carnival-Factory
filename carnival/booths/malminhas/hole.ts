/**
 * The fishing hole in the lake's ice: chiselled open with ice chips flying,
 * dark water with the bobber floating in it, pulled under with spreading
 * ripples when a fish bites, and freezing shut again once the fisher is home.
 */
import { theme } from '../../../src/northpole/theme';
import { HOLE, type Spot } from './layout';
import { bobberDip, holeOpen, stageOf, type Trip } from './trip';

const { colors } = theme;

/** Ice chips flying up from the hole while it is chiselled. */
function chips(ctx: CanvasRenderingContext2D, k: number) {
  ctx.fillStyle = colors.snowLit;
  for (let n = 0; n < 7; n++) {
    const hop = (k * 5 + n * 0.37) % 1;
    const side = n % 2 ? 1 : -1;
    ctx.globalAlpha = 1 - hop;
    ctx.fillRect(
      HOLE.x + side * (1.5 + hop * (3 + n * 0.5)),
      HOLE.y - Math.sin(hop * Math.PI) * (4 + n * 0.4),
      0.8,
      0.8,
    );
  }
  ctx.globalAlpha = 1;
}

/** The hole, as open as it is at `time`: dark water inside a rim of chipped ice, or a sealed scar. */
function hole(ctx: CanvasRenderingContext2D, trip: Trip, time: number) {
  const open = holeOpen(trip, time);
  const { stage, k } = stageOf(trip, time);
  if (stage === 'inside' || open > 0) {
    // The patch of fresh ice where the hole was, paler while it seals.
    ctx.fillStyle = colors.snow;
    ctx.globalAlpha = 0.5;
    ctx.beginPath();
    ctx.ellipse(HOLE.x, HOLE.y, 5.8, 2.7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  if (open > 0) {
    ctx.fillStyle = colors.snowLit;
    ctx.beginPath();
    ctx.ellipse(HOLE.x, HOLE.y, 5 * open + 0.6, 2.4 * open + 0.3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = colors.night;
    ctx.beginPath();
    ctx.ellipse(HOLE.x, HOLE.y + 0.2, 4.4 * open, 2 * open, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = colors.surface;
    ctx.beginPath();
    ctx.ellipse(HOLE.x + 0.6, HOLE.y + 0.6, 3.4 * open, 1.2 * open, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  if (stage === 'dig') chips(ctx, k);
}

/** Where the bobber floats at `time`: bobbing gently, and pulled down while a fish bites. */
export function bobberAt(trip: Trip, time: number): Spot {
  return { x: HOLE.x, y: HOLE.y - 0.6 + Math.sin(time / 420) * 0.25 + bobberDip(trip, time) * 1.2 };
}

/** The bobber floating in the hole, pulled under while a fish bites, with ripples spreading. */
function bobber(ctx: CanvasRenderingContext2D, trip: Trip, time: number) {
  const { stage } = stageOf(trip, time);
  if (stage !== 'wait') return;
  const dip = bobberDip(trip, time);
  const { y } = bobberAt(trip, time);
  ctx.strokeStyle = colors.ice;
  ctx.lineWidth = 0.3;
  for (let n = 0; n < 2; n++) {
    const spread = (time / 1_400 + n / 2) % 1;
    ctx.globalAlpha = (1 - spread) * (0.35 + dip * 0.6);
    ctx.beginPath();
    ctx.ellipse(HOLE.x, HOLE.y + 0.2, 1 + spread * 3.2, 0.45 + spread * 1.4, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = colors.snow;
  ctx.beginPath();
  ctx.arc(HOLE.x, y, 1.1, 0, Math.PI);
  ctx.fill();
  ctx.fillStyle = colors.berry;
  ctx.beginPath();
  ctx.arc(HOLE.x, y, 1.1 * (1 - dip * 0.5), Math.PI, 0);
  ctx.fill();
}

/** The hole and its bobber at `time`. */
export function drawHole(ctx: CanvasRenderingContext2D, trip: Trip, time: number) {
  hole(ctx, trip, time);
  bobber(ctx, trip, time);
}
