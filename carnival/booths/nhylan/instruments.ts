/**
 * What each penguin holds, drawn over its body with its flippers reaching to
 * it: the singers' open scores, a violin and a cello with bows that draw back
 * and forth, a flute, a trumpet that lifts on the beat and a pair of timpani
 * struck on every beat. Everything moves from the beat's phase.
 */
import { drum } from '../../../src/northpole/diorama';
import { theme } from '../../../src/northpole/theme';
import type { Role } from './ensemble';
import { drawFlipper, type Pose } from './penguin';
import { blob } from './sky';

const { colors } = theme;

/** A stroked line from (x1, y1) to (x2, y2), `width` thick, in `colour`. */
function line(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  width: number,
  colour: string,
) {
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

/** The open score a singer holds at the chest, both flippers on it. */
function score(ctx: CanvasRenderingContext2D, pose: Pose) {
  const { x, h } = pose;
  const y = pose.y - h * 0.42;
  ctx.fillStyle = colors.cream;
  ctx.beginPath();
  ctx.moveTo(x - h * 0.28, y - h * 0.08);
  ctx.lineTo(x, y);
  ctx.lineTo(x + h * 0.28, y - h * 0.08);
  ctx.lineTo(x + h * 0.28, y + h * 0.1);
  ctx.lineTo(x, y + h * 0.18);
  ctx.lineTo(x - h * 0.28, y + h * 0.1);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = colors.berry;
  ctx.fillRect(x - h * 0.01, y, h * 0.02, h * 0.18);
  drawFlipper(ctx, pose, -1, { x: x - h * 0.27, y: y + h * 0.05 });
  drawFlipper(ctx, pose, 1, { x: x + h * 0.27, y: y + h * 0.05 });
}

/** A string instrument's wooden body at (x, y), `rx` by `ry`, tilted by `tilt`, with its f-holes. */
function strings(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  tilt: number,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.fillStyle = colors.wood;
  blob(ctx, 0, -ry * 0.45, rx * 0.8, ry * 0.5);
  blob(ctx, 0, ry * 0.35, rx, ry * 0.6);
  ctx.fillStyle = colors.gingerbread;
  blob(ctx, -rx * 0.3, ry * 0.2, rx * 0.4, ry * 0.4);
  ctx.fillStyle = colors.cocoa;
  ctx.fillRect(-rx * 0.12, -ry * 1.8, rx * 0.24, ry * 1.6);
  ctx.restore();
}

/** A violin under the chin and its bow drawing across, `bow` from -1 to 1. */
function violin(ctx: CanvasRenderingContext2D, pose: Pose, bow: number) {
  const { x, y, h } = pose;
  strings(ctx, x - h * 0.2, y - h * 0.55, h * 0.1, h * 0.1, -1.1);
  const hand = { x: x + h * 0.05 + bow * h * 0.15, y: y - h * 0.42 };
  line(
    ctx,
    hand.x - h * 0.3,
    hand.y - h * 0.2,
    hand.x + h * 0.25,
    hand.y + h * 0.1,
    h * 0.03,
    colors.cream,
  );
  drawFlipper(ctx, pose, -1, { x: x - h * 0.45, y: y - h * 0.68 });
  drawFlipper(ctx, pose, 1, hand);
}

/** A cello standing in front, bowed side to side, `bow` from -1 to 1. */
function cello(ctx: CanvasRenderingContext2D, pose: Pose, bow: number) {
  const { x, y, h } = pose;
  line(ctx, x - h * 0.05, y, x - h * 0.05, y - h * 0.05, h * 0.03, colors.ink);
  strings(ctx, x - h * 0.05, y - h * 0.3, h * 0.2, h * 0.2, -0.12);
  const hand = { x: x + bow * h * 0.2, y: y - h * 0.28 };
  line(
    ctx,
    hand.x - h * 0.3,
    hand.y + h * 0.02,
    hand.x + h * 0.3,
    hand.y - h * 0.02,
    h * 0.03,
    colors.cream,
  );
  drawFlipper(ctx, pose, -1, { x: x - h * 0.13, y: y - h * 0.62 });
  drawFlipper(ctx, pose, 1, hand);
}

/** A flute held out to the right from the beak. */
function flute(ctx: CanvasRenderingContext2D, pose: Pose) {
  const { x, y, h } = pose;
  const mouth = { x: x + h * 0.05, y: y - h * 0.68 };
  line(
    ctx,
    mouth.x - h * 0.05,
    mouth.y,
    mouth.x + h * 0.55,
    mouth.y + h * 0.12,
    h * 0.05,
    colors.slab,
  );
  drawFlipper(ctx, pose, -1, { x: mouth.x + h * 0.15, y: mouth.y + h * 0.04 });
  drawFlipper(ctx, pose, 1, { x: mouth.x + h * 0.38, y: mouth.y + h * 0.09 });
}

/** A gold trumpet raised from the beak, lifting higher on each beat by `lift`. */
function trumpet(ctx: CanvasRenderingContext2D, pose: Pose, lift: number) {
  const { x, y, h } = pose;
  const mouth = { x: x + h * 0.05, y: y - h * 0.66 };
  const end = { x: mouth.x + h * 0.5, y: mouth.y - h * (0.12 + lift * 0.12) };
  line(ctx, mouth.x, mouth.y, end.x, end.y, h * 0.05, colors.gold);
  ctx.fillStyle = colors.gold;
  ctx.beginPath();
  ctx.moveTo(end.x - h * 0.06, end.y);
  ctx.lineTo(end.x + h * 0.08, end.y - h * 0.12);
  ctx.lineTo(end.x + h * 0.12, end.y + h * 0.06);
  ctx.closePath();
  ctx.fill();
  drawFlipper(ctx, pose, 1, { x: mouth.x + h * 0.25, y: (mouth.y + end.y) / 2 });
}

/** A pair of copper timpani in front, and the mallets falling on the beat, `lift` from 0 to 1. */
function timpani(ctx: CanvasRenderingContext2D, pose: Pose, lift: number) {
  const { x, y, h } = pose;
  for (const side of [-1, 1]) {
    drum(
      ctx,
      x + side * h * 0.28,
      y + h * 0.08,
      h * 0.24,
      h * 0.22,
      [colors.gingerbread, colors.gold],
      3,
      0,
      colors.cream,
    );
    const hand = { x: x + side * h * 0.3, y: y - h * (0.2 + lift * 0.25) };
    drawFlipper(ctx, pose, side === -1 ? -1 : 1, hand);
    line(ctx, hand.x, hand.y, hand.x + side * h * 0.05, hand.y + h * 0.12, h * 0.03, colors.wood);
    ctx.fillStyle = colors.cream;
    blob(ctx, hand.x + side * h * 0.05, hand.y + h * 0.13, h * 0.04, h * 0.04);
  }
}

/** Draws the instrument `role` plays in `pose`'s flippers at `phase` of the beat, from 0 to 1. */
export function drawInstrument(
  ctx: CanvasRenderingContext2D,
  role: Role,
  pose: Pose,
  phase: number,
) {
  const lift = Math.sin(phase * Math.PI);
  const bow = Math.sin(phase * Math.PI * 2);
  if (role === 'singer') score(ctx, pose);
  else if (role === 'violin') violin(ctx, pose, bow);
  else if (role === 'cello') cello(ctx, pose, -bow);
  else if (role === 'flute') flute(ctx, pose);
  else if (role === 'trumpet') trumpet(ctx, pose, lift);
  else timpani(ctx, pose, lift);
}
