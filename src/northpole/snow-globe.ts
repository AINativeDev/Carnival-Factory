/**
 * The snow globe on The Factory's roof (issue #337): the Tessl mark standing
 * on a snowdrift under glass, tinted with the dusk inside, on a dark wooden
 * base with a gold band. It tips on its base and its snow flies when it's
 * shaken (snow-globe-shake.ts), and the mark itself stands still.
 */
import { globeTilt, snowFlakes } from './snow-globe-shake';
import { MARK_SIZE } from './tessl-mark-path';
import { drawTesslMark, MARK_MIDDLE } from './tessl-mark';
import { theme } from './theme';

const { colors } = theme;

/** The globe's glass radius and its base's height, in world pixels. */
export const GLOBE = { radius: 36, base: 14 };

/** How tall the globe stands over its roof, base and glass, in world pixels. */
export const GLOBE_HEIGHT = GLOBE.base + GLOBE.radius * 2 - 4;

/** The mark's width: two thirds of the globe's. */
const MARK_WIDTH = (GLOBE.radius * 4) / 3;

/** The wooden base the glass sits in, its gold band round the middle. */
function base(ctx: CanvasRenderingContext2D) {
  const { base: tall } = GLOBE;
  ctx.fillStyle = colors.cocoa;
  ctx.beginPath();
  ctx.moveTo(-26, 0);
  ctx.lineTo(26, 0);
  ctx.lineTo(20, -tall);
  ctx.lineTo(-20, -tall);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = colors.gold;
  ctx.fillRect(-23, -tall * 0.6, 46, 3);
}

/** What's inside the glass, clipped to it: the dusk, the drift, the mark standing on it and the snow. */
function inside(ctx: CanvasRenderingContext2D, middle: number, time: number, close: boolean) {
  const { radius } = GLOBE;
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, middle, radius, 0, Math.PI * 2);
  ctx.globalAlpha = 0.85;
  ctx.fillStyle = colors.dusk;
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.clip();
  ctx.fillStyle = colors.snow;
  ctx.beginPath();
  ctx.ellipse(0, middle + radius * 0.85, radius * 0.9, radius * 0.35, 0, 0, Math.PI * 2);
  ctx.fill();
  // The mark's foot sinks a little into the drift's top.
  const scale = MARK_WIDTH / MARK_SIZE.w;
  const foot = middle + radius * 0.5 + 3;
  drawTesslMark(ctx, 0, foot - (MARK_SIZE.h - MARK_MIDDLE.y) * scale, MARK_WIDTH);
  ctx.fillStyle = colors.snow;
  for (const flake of snowFlakes(time, close)) {
    ctx.beginPath();
    ctx.arc(flake.x * radius, middle + flake.y * radius, 1.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** The glass over it all: a shine from the upper left and a faint rim. */
function glass(ctx: CanvasRenderingContext2D, middle: number) {
  const { radius } = GLOBE;
  ctx.fillStyle = colors.snow;
  ctx.globalAlpha = 0.35;
  ctx.beginPath();
  ctx.ellipse(
    -radius * 0.42,
    middle - radius * 0.45,
    radius * 0.24,
    radius * 0.12,
    -0.7,
    0,
    Math.PI * 2,
  );
  ctx.fill();
  ctx.globalAlpha = 0.3;
  ctx.strokeStyle = colors.snow;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, middle, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 1;
}

/**
 * The snow globe standing at (`x`, `roof`), with a soft green glow behind it
 * against the dusk sky. `close` says someone is at The Factory, which shakes it harder.
 */
export function drawSnowGlobe(
  ctx: CanvasRenderingContext2D,
  x: number,
  roof: number,
  time: number,
  close: boolean,
) {
  const middle = -GLOBE.base - GLOBE.radius + 4;
  ctx.save();
  ctx.translate(x, roof);
  ctx.fillStyle = colors.tessl;
  ctx.globalAlpha = 0.08;
  for (const r of [1.6, 1.3]) {
    ctx.beginPath();
    ctx.arc(0, middle, GLOBE.radius * r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // It tips on its base's foot, the whole globe together.
  ctx.rotate(globeTilt(time, close));
  base(ctx);
  inside(ctx, middle, time, close);
  glass(ctx, middle);
  ctx.restore();
}
