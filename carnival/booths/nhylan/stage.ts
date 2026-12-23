/**
 * The concert itself: the riser, every penguin with its instrument, swaying
 * and singing to the beat, back to front, and the conductor beating time
 * with a baton. The penguin the pointer is over turns to it and sings out.
 */
import { box, iso, type Point } from '../../../src/northpole/diorama';
import { theme } from '../../../src/northpole/theme';
import { CONDUCTOR, feetOf, PLAYERS, RISER } from './ensemble';
import { drawInstrument } from './instruments';
import { drawSolo } from './notes';
import { drawFlipper, drawPenguin, type Pose } from './penguin';
import { poseOf } from './pose';
import { BEAT, beatPhase } from './tempo';

const { colors } = theme;

/** The conductor from behind, the baton rising between beats and falling on each one. */
function conductor(ctx: CanvasRenderingContext2D, time: number) {
  const feet = iso(CONDUCTOR.gx, CONDUCTOR.gy);
  const phase = beatPhase(time);
  const rise = Math.sin(phase * Math.PI);
  const pose: Pose = {
    ...feet,
    h: CONDUCTOR.h,
    sway: Math.sin((time / BEAT) * Math.PI) * 0.05,
    look: 0,
    sing: 0,
  };
  drawPenguin(ctx, pose, true);
  const k = CONDUCTOR.h / 11;
  const hand = { x: feet.x + (4 + rise * 1.5) * k, y: feet.y - (7 + rise * 4) * k };
  drawFlipper(ctx, pose, 1, hand);
  drawFlipper(ctx, pose, -1, { x: feet.x - 4 * k, y: feet.y - (6 + rise * 1.5) * k });
  const tip = { x: hand.x + (2.5 - rise) * k, y: hand.y - 4.5 * k };
  ctx.strokeStyle = colors.snow;
  ctx.lineWidth = 0.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(hand.x, hand.y);
  ctx.lineTo(tip.x, tip.y);
  ctx.stroke();
  // A soft glow at the tip as it lands on the beat, so a visitor can see when to tap.
  ctx.fillStyle = colors.glow;
  ctx.globalAlpha = 0.25 + (1 - rise) * 0.5;
  ctx.beginPath();
  ctx.arc(tip.x, tip.y, 1 + (1 - rise) * 1.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}

/** The whole concert at `time`; `heard` is the index of the penguin the pointer is over, or -1. */
export function drawStage(
  ctx: CanvasRenderingContext2D,
  time: number,
  swell: number,
  heard: number,
  near: Point | undefined,
) {
  box(
    ctx,
    RISER.gx,
    RISER.gy,
    RISER.w,
    RISER.d,
    RISER.h,
    colors.gingerbread,
    colors.wood,
    colors.cocoa,
  );
  const order = PLAYERS.map((player, n) => ({ player, n })).sort(
    (a, b) => feetOf(a.player).y - feetOf(b.player).y,
  );
  for (const { player, n } of order) {
    const pose = poseOf(player, n, time, swell, n === heard ? near : undefined);
    drawPenguin(ctx, pose);
    drawInstrument(ctx, player.role, pose, beatPhase(time + n * 40));
    if (n === heard) drawSolo(ctx, time, { x: pose.x + 2, y: pose.y - pose.h - 1 });
  }
  conductor(ctx, time);
}

/** Where the music rises from: above each penguin's head. */
export function musicSources(): Point[] {
  return PLAYERS.filter((_, n) => n % 2 === 0).map((player) => {
    const feet = feetOf(player);
    return { x: feet.x, y: feet.y - player.h - 2 };
  });
}
