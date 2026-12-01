/**
 * The snow globe on The Factory's roof (issue #337): the Tessl mark standing
 * on a snowdrift under glass, tinted with the dusk inside, on a dark wooden
 * base with a gold band. It tips on its base and its snow flies when it's
 * shaken (snow-globe-shake.ts), and the mark itself stands still, until a
 * visitor plays with it: clicks wind it up and the fifth bursts it
 * (globe-play.ts, snow-globe-burst.ts).
 */
import { apart, burstAge, stillGlobe, tension, type GlobePlay } from './globe-play';
import { drawFlash, drawPuff, drawSparkles, drawWindGlow, windGlow } from './snow-globe-burst';
import { globeTilt, snowFlakes } from './snow-globe-shake';
import { MARK_SIZE } from './tessl-mark-path';
import { drawTesslMark, MARK_MIDDLE } from './tessl-mark';
import { theme } from './theme';

const { colors } = theme;

/** The globe's glass radius and its base's height, in world pixels. */
export const GLOBE = { radius: 36, base: 14 };

/** How tall the globe stands over its roof, base and glass, in world pixels. */
export const GLOBE_HEIGHT = GLOBE.base + GLOBE.radius * 2 - 4;

/** Where the glass's middle is, in world pixels above the roof: it sits a little down in its base. */
export const GLOBE_MIDDLE = -GLOBE.base - GLOBE.radius + 4;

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
function inside(
  ctx: CanvasRenderingContext2D,
  middle: number,
  time: number,
  close: boolean,
  play: GlobePlay,
) {
  const { radius } = GLOBE;
  const loose = { apart: apart(play, time), wound: tension(play, time), time };
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, middle, radius, 0, Math.PI * 2);
  ctx.globalAlpha = 0.85;
  ctx.fillStyle = colors.dusk;
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.clip();
  drawWindGlow(ctx, middle, radius, windGlow(loose.wound, loose.apart));
  ctx.fillStyle = colors.snow;
  ctx.beginPath();
  ctx.ellipse(0, middle + radius * 0.85, radius * 0.9, radius * 0.35, 0, 0, Math.PI * 2);
  ctx.fill();
  // The mark's foot sinks a little into the drift's top.
  const scale = MARK_WIDTH / MARK_SIZE.w;
  const foot = middle + radius * 0.5 + 3;
  const mark = { x: 0, y: foot - (MARK_SIZE.h - MARK_MIDDLE.y) * scale };
  drawTesslMark(ctx, mark.x, mark.y, MARK_WIDTH, loose);
  const age = burstAge(play, time);
  if (age !== undefined) drawSparkles(ctx, mark, scale, age);
  ctx.fillStyle = colors.snow;
  for (const flake of snowFlakes(time, close, play)) {
    ctx.beginPath();
    ctx.arc(flake.x * radius, middle + flake.y * radius, 1.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** The glass over it all: a shine from the upper left and a faint rim, green once it's wound up. */
function glass(ctx: CanvasRenderingContext2D, middle: number, wound: boolean) {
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
  ctx.globalAlpha = wound ? 0.55 : 0.3;
  ctx.strokeStyle = wound ? colors.aurora : colors.snow;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, middle, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 1;
}

/**
 * The snow globe standing at (`x`, `roof`), with a soft green glow behind it
 * against the dusk sky. `close` says someone is at The Factory, which shakes
 * it harder, and `play` is how a visitor has clicked on it.
 */
export function drawSnowGlobe(
  ctx: CanvasRenderingContext2D,
  x: number,
  roof: number,
  time: number,
  close: boolean,
  play: GlobePlay = stillGlobe(),
) {
  const middle = GLOBE_MIDDLE;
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
  ctx.rotate(globeTilt(time, close, play));
  base(ctx);
  inside(ctx, middle, time, close, play);
  glass(ctx, middle, tension(play, time) > 0.5);
  const age = burstAge(play, time);
  if (age !== undefined) {
    drawFlash(ctx, middle, GLOBE.radius, age);
    drawPuff(ctx, middle - GLOBE.radius, age);
  }
  ctx.restore();
}
