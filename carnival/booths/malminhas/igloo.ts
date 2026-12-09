/**
 * The igloo, the booth's hero: a dome of snow blocks lit from the upper left,
 * with its entrance tunnel at the front, a warm doorway, an ice window that
 * glows brighter as the pointer comes near, and steam curling from its vent.
 */
import { glow, shadow } from '../../../src/northpole/diorama';
import { theme } from '../../../src/northpole/theme';
import { DOOR, IGLOO, type Spot } from './layout';

const { colors } = theme;

/** The igloo's ice window, on the lit left of the dome. */
export const WINDOW: Spot = { x: 21, y: 61 };

/** The outline of a dome standing on (x, y): its upper half `h` tall, its base seen from above. */
function domePath(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, h: number) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, h, 0, Math.PI, Math.PI * 2);
  ctx.ellipse(x, y, rx, rx / 2, 0, 0, Math.PI);
  ctx.closePath();
}

/** A ring of blocks `f` of the way up a dome: its middle, and how far it reaches across. */
function ring(y: number, rx: number, h: number, f: number) {
  return { y: y - h * f, r: rx * Math.sqrt(1 - f * f) };
}

/**
 * A dome of snow blocks on (x, y), `rx` round and `h` tall, in `courses` rows:
 * lit on the left, shaded on the right, with the seams between its blocks.
 */
function snowDome(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  h: number,
  courses: number,
) {
  const light = ctx.createLinearGradient(x - rx, y - h, x + rx, y);
  light.addColorStop(0, colors.snowLit);
  light.addColorStop(0.45, colors.snow);
  light.addColorStop(0.8, colors.snowShade);
  light.addColorStop(1, colors.slab);
  ctx.fillStyle = light;
  domePath(ctx, x, y, rx, h);
  ctx.fill();
  ctx.save();
  domePath(ctx, x, y, rx, h);
  ctx.clip();
  ctx.strokeStyle = colors.slabShade;
  ctx.lineWidth = 0.35;
  ctx.globalAlpha = 0.55;
  for (let i = 0; i < courses; i++) {
    const low = ring(y, rx, h, i / courses);
    const high = ring(y, rx, h, (i + 1) / courses);
    ctx.beginPath();
    ctx.ellipse(x, high.y, Math.max(high.r, 0.01), Math.max(high.r, 0.01) / 2, 0, 0, Math.PI);
    ctx.stroke();
    // The seams between this row's blocks, staggered from the row below.
    const blocks = Math.max(2, 8 - i);
    ctx.beginPath();
    for (let j = 0; j < blocks; j++) {
      const a = ((j + (i % 2) * 0.5 + 0.25) / blocks) * Math.PI;
      ctx.moveTo(x + Math.cos(a) * low.r, low.y + (Math.sin(a) * low.r) / 2);
      ctx.lineTo(x + Math.cos(a) * high.r, high.y + (Math.sin(a) * high.r) / 2);
    }
    ctx.stroke();
  }
  ctx.restore();
}

/** The doorway at the end of the tunnel: dark inside, lit warm from within. */
function doorway(ctx: CanvasRenderingContext2D, time: number) {
  const arch = (w: number, h: number) => {
    ctx.beginPath();
    ctx.moveTo(DOOR.x - w, DOOR.y);
    ctx.lineTo(DOOR.x - w, DOOR.y - h + w);
    ctx.arc(DOOR.x, DOOR.y - h + w, w, Math.PI, 0);
    ctx.lineTo(DOOR.x + w, DOOR.y);
    ctx.closePath();
  };
  ctx.fillStyle = colors.slabShade;
  arch(4.4, 9);
  ctx.fill();
  ctx.fillStyle = colors.shadow;
  arch(3.5, 7.8);
  ctx.fill();
  ctx.fillStyle = colors.lantern;
  ctx.globalAlpha = 0.35 + 0.06 * Math.sin(time / 700);
  arch(2.6, 5.6);
  ctx.fill();
  ctx.globalAlpha = 1;
  glow(ctx, DOOR.x, DOOR.y - 2, 9, 0.8);
}

/** The ice window, brighter when the pointer is `near`, from 0 far to 1 right over it. */
function iceWindow(ctx: CanvasRenderingContext2D, time: number, near: number) {
  const warm = 0.75 + 0.12 * Math.sin(time / 1_300) + 0.25 * near;
  glow(ctx, WINDOW.x, WINDOW.y, 8 + 4 * near, warm);
  ctx.fillStyle = colors.snowShade;
  ctx.beginPath();
  ctx.roundRect(WINDOW.x - 3.6, WINDOW.y - 2.8, 7.2, 5.6, 1.2);
  ctx.fill();
  ctx.fillStyle = colors.lantern;
  ctx.globalAlpha = Math.min(1, warm);
  ctx.beginPath();
  ctx.roundRect(WINDOW.x - 2.7, WINDOW.y - 2, 5.4, 4, 0.8);
  ctx.fill();
  ctx.fillStyle = colors.glow;
  ctx.globalAlpha = 0.6 * Math.min(1, warm);
  ctx.fillRect(WINDOW.x - 2.2, WINDOW.y - 1.6, 1.6, 3.2);
  ctx.globalAlpha = 1;
}

/** Steam from the vent at the top of the dome: soft puffs rising, swelling and fading. */
function steam(ctx: CanvasRenderingContext2D, time: number) {
  const vent = { x: IGLOO.x + 2, y: IGLOO.y - IGLOO.h + 1 };
  ctx.fillStyle = colors.cloud;
  for (let n = 0; n < 4; n++) {
    const k = (time / 3_600 + n / 4) % 1;
    ctx.globalAlpha = 0.45 * (1 - k) * Math.min(1, k * 6);
    ctx.beginPath();
    ctx.arc(vent.x + Math.sin(k * 5 + n) * 2 + k * 4, vent.y - k * 16, 1.4 + k * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/** The whole igloo at `time`; `near` is how close the pointer is to its window, from 0 to 1. */
export function drawIgloo(ctx: CanvasRenderingContext2D, time: number, near: number) {
  const { x, y, rx, h } = IGLOO;
  shadow(ctx, x + 4, y + 3, rx * 2.4);
  steam(ctx, time);
  snowDome(ctx, x, y, rx, h, 6);
  // A little snow cap round the vent.
  ctx.fillStyle = colors.slabShade;
  ctx.beginPath();
  ctx.ellipse(x + 2, y - h + 1.2, 2.2, 0.9, 0, 0, Math.PI * 2);
  ctx.fill();
  iceWindow(ctx, time, near);
  shadow(ctx, DOOR.x + 2, DOOR.y + 0.5, 20);
  snowDome(ctx, DOOR.x - 1, DOOR.y - 4.4, 9.5, 10.5, 3);
  doorway(ctx, time);
}
