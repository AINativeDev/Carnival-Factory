/**
 * The ice fisher: bundled up in a red parka with a fur-trimmed hood, a gold
 * scarf and mint mittens. They step out of the igloo's doorway, walk to the
 * lake with the rod on their shoulder, chisel the hole, cast and wait, reel in
 * with a hop when a fish comes up, and carry it home. Their eyes follow the
 * pointer while it is over the drawing.
 */
import { shadow } from '../../../src/northpole/diorama';
import { theme } from '../../../src/northpole/theme';
import { caughtFish, chisel, flyingBobber, line, rod } from './gear';
import { bobberAt } from './hole';
import { HOLE, type Spot } from './layout';
import { bobberDip, ease, fisherSpot, stageOf, type Trip } from './trip';

const { colors } = theme;

/** The fisher's body and face, in their own units: feet at 0, 0, `facing` 1 for right. */
function body(ctx: CanvasRenderingContext2D, facing: 1 | -1, step: number, eyes: Spot, hand: Spot) {
  // Boots and trousers, stepping when walking.
  ctx.fillStyle = colors.cocoa;
  ctx.fillRect(-2.5 + step * 0.5, -4.6, 2.2, 4.2);
  ctx.fillRect(0.3 - step * 0.5, -4.6, 2.2, 4.2);
  ctx.fillStyle = colors.ink;
  for (const x of [-1.5 + step, 1.5 - step]) {
    ctx.beginPath();
    ctx.ellipse(x + 0.4, -0.5, 1.7, 0.9, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // The parka, shaded on the side away from the light.
  ctx.fillStyle = colors.berry;
  ctx.beginPath();
  ctx.moveTo(-4.4, -3.6);
  ctx.lineTo(4.4, -3.6);
  ctx.lineTo(3.4, -10.6);
  ctx.quadraticCurveTo(0, -12.4, -3.4, -10.6);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = colors.shadow;
  ctx.globalAlpha = 0.25;
  ctx.beginPath();
  ctx.moveTo(0.8 * facing, -3.6);
  ctx.lineTo(4.4 * facing, -3.6);
  ctx.lineTo(3.4 * facing, -10.6);
  ctx.lineTo(0.8 * facing, -11.6);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = colors.cream;
  ctx.beginPath();
  ctx.roundRect(-4.6, -4.7, 9.2, 1.5, 0.7);
  ctx.fill();
  ctx.fillStyle = colors.gold;
  for (const y of [-6.2, -8.2]) ctx.fillRect(-0.35, y, 0.7, 0.7);
  // The arm out to the mittened hand.
  ctx.strokeStyle = colors.berry;
  ctx.lineCap = 'round';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0.6, -9.6);
  ctx.lineTo(hand.x, hand.y);
  ctx.stroke();
  ctx.fillStyle = colors.mint;
  ctx.beginPath();
  ctx.arc(hand.x, hand.y, 1.1, 0, Math.PI * 2);
  ctx.fill();
  // The scarf, then the hood with its fur ruff round a round face.
  ctx.fillStyle = colors.gold;
  ctx.beginPath();
  ctx.ellipse(0, -11, 3.3, 1.1, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-2.6, -11, 1.3, 3.6);
  ctx.fillStyle = colors.berry;
  ctx.beginPath();
  ctx.arc(-0.3, -14.4, 3.9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = colors.cream;
  ctx.beginPath();
  ctx.arc(0.3, -14.2, 3.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = colors.horizon;
  ctx.beginPath();
  ctx.arc(0.5, -14.1, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = colors.berry;
  ctx.globalAlpha = 0.35;
  for (const x of [-0.7, 2]) {
    ctx.beginPath();
    ctx.arc(x, -13.3, 0.55, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = colors.ink;
  for (const x of [-0.2, 1.4]) {
    ctx.beginPath();
    ctx.arc(x + eyes.x, -14.6 + eyes.y, 0.35, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillRect(0.2 + eyes.x * 0.5, -13 + eyes.y * 0.5, 1, 0.3);
}

/** Where the fisher's eyes turn, in their own units: towards `look` if it is there, else ahead. */
function eyesFor(at: Spot, facing: 1 | -1, look?: Spot): Spot {
  if (!look) return { x: 0.3, y: 0.15 };
  const dx = look.x - at.x;
  const dy = look.y - (at.y - 14);
  const far = Math.max(1, Math.hypot(dx, dy));
  return { x: ((dx * facing) / far) * 0.5, y: (dy / far) * 0.4 };
}

/** The fisher at `time` with whatever they hold, looking at `look` when the pointer is there. */
export function drawFisher(ctx: CanvasRenderingContext2D, trip: Trip, time: number, look?: Spot) {
  const at = fisherSpot(trip, time);
  if (at.inside) return;
  const { stage, k } = stageOf(trip, time);
  const grow = 0.85 + 0.15 * at.emerging;
  const bob = at.walking ? Math.abs(Math.sin(time / 140)) * 0.6 : 0;
  const hop = stage === 'reel' && trip.caught ? Math.sin(k * Math.PI) * 1.8 : 0;
  const feet = { x: at.x, y: at.y - (1 - at.emerging) * 2.5 - bob - hop };
  /** A point in the fisher's own units, on the drawing. */
  const world = (x: number, y: number): Spot => ({
    x: feet.x + x * at.facing * grow,
    y: feet.y + y * grow,
  });

  let hand = { x: 3, y: -7 };
  if (stage === 'dig') hand = { x: 3.2, y: -8.6 + Math.abs(Math.sin(time / 170)) * 1.6 };
  ctx.globalAlpha = 1;
  if (at.emerging >= 1) shadow(ctx, at.x + 0.5, at.y, 9);
  ctx.save();
  ctx.globalAlpha = 0.25 + 0.75 * at.emerging;
  ctx.translate(feet.x, feet.y);
  ctx.scale(at.facing * grow, grow);
  body(
    ctx,
    at.facing,
    at.walking ? Math.sin(time / 140) * 1.4 : 0,
    eyesFor(at, at.facing, look),
    hand,
  );
  ctx.restore();
  ctx.globalAlpha = 1;
  if (at.emerging < 1) return;

  const grip = world(hand.x, hand.y);
  if (stage === 'out' || stage === 'home') {
    rod(ctx, grip, world(-6, -19));
    if (stage === 'home' && trip.caught) caughtFish(ctx, world(3.4, -4), Math.PI / 2, time);
    return;
  }
  if (stage === 'dig') {
    const lift = 1 - Math.abs(Math.sin(time / 170));
    chisel(ctx, grip, { x: HOLE.x - 1.5, y: HOLE.y - lift * 3.5 });
    return;
  }
  if (stage === 'cast') {
    const e = ease(k);
    const tip = world(-4 + 13 * e, -19 + 3 * e);
    rod(ctx, grip, tip);
    const end = bobberAt(trip, time);
    const flying = {
      x: tip.x + (end.x - tip.x) * e,
      y: tip.y + (end.y - tip.y) * e - Math.sin(e * Math.PI) * 4,
    };
    line(ctx, tip, flying);
    flyingBobber(ctx, flying);
    return;
  }
  if (stage === 'wait') {
    const tip = world(9, -16 + bobberDip(trip, time) * 2.4);
    rod(ctx, grip, tip);
    line(ctx, tip, bobberAt(trip, time));
    return;
  }
  // Reeling in: the line comes up out of the hole, with a fish on it or not.
  const e = ease(k);
  const tip = world(9 - 2 * e, -16 - 4 * e);
  rod(ctx, grip, tip);
  const end = {
    x: HOLE.x + (tip.x + 1 - HOLE.x) * e,
    y: HOLE.y + (tip.y + 6 - HOLE.y) * e - Math.sin(e * Math.PI) * 3,
  };
  line(ctx, tip, end);
  if (trip.caught) caughtFish(ctx, { x: end.x, y: end.y + 2 }, Math.PI / 2, time);
}
