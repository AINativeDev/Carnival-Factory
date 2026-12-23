/**
 * The bright winter day round the church: a clear sky with a low sun at the
 * upper left, clouds drifting, snowy ridges and hills, the slab of snow the
 * concert stands on, a few pines, and snow falling gently through the sunshine.
 */
import { box, iso, pine } from '../../../src/northpole/diorama';
import { theme } from '../../../src/northpole/theme';

const { colors } = theme;

/** How far the slab reaches each way from its middle, and how thick it is. */
const REACH = 22;
const DEPTH = 6;
/** Where the sun hangs, so the light comes from the upper left as everywhere else. */
const SUN = { x: 15, y: 15 };

/** A soft round blob, for clouds, drifts and snowflakes. */
export function blob(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

/** Where along a loop of `span` the value `at` falls, from 0 up to `span`. */
function wrap(at: number, span: number) {
  return ((at % span) + span) % span;
}

/** The clear sky, the sun with its soft halo, and clouds drifting slowly to the right. */
export function drawSky(ctx: CanvasRenderingContext2D, time: number) {
  const sky = ctx.createLinearGradient(0, 0, 0, 62);
  sky.addColorStop(0, colors.ice);
  sky.addColorStop(0.7, colors.cloud);
  sky.addColorStop(1, colors.snowLit);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 100, 100);
  const breathe = 1 + Math.sin(time / 1800) * 0.05;
  ctx.fillStyle = colors.glow;
  for (const [r, alpha] of [
    [16, 0.18],
    [10, 0.3],
    [6, 1],
  ] as const) {
    ctx.globalAlpha = alpha;
    blob(ctx, SUN.x, SUN.y, r * breathe, r * breathe);
  }
  ctx.fillStyle = colors.snowLit;
  blob(ctx, SUN.x, SUN.y, 4, 4);
  ctx.fillStyle = colors.snow;
  ctx.globalAlpha = 0.85;
  for (let n = 0; n < 3; n++) {
    const x = wrap(n * 45 + time / 700, 150) - 25;
    const y = 10 + n * 9;
    blob(ctx, x, y, 9, 2.4);
    blob(ctx, x + 4, y - 1.6, 5, 2.4);
  }
  ctx.globalAlpha = 1;
}

/** One ridge of peaks along `base`, each peak capped with snow lit from the left. */
function ridge(
  ctx: CanvasRenderingContext2D,
  base: number,
  peaks: readonly number[],
  fill: string,
) {
  const step = 100 / (peaks.length - 1);
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(0, 100);
  peaks.forEach((peak, n) => {
    ctx.lineTo(n * step, base - peak);
  });
  ctx.lineTo(100, 100);
  ctx.fill();
  ctx.fillStyle = colors.snow;
  peaks.forEach((peak, n) => {
    const x = n * step;
    const y = base - peak;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - step * 0.3, y + 3.5);
    ctx.lineTo(x + step * 0.25, y + 3);
    ctx.fill();
  });
}

/** The far ridges and the rolling snowy hills behind the slab. */
export function drawHills(ctx: CanvasRenderingContext2D) {
  ridge(ctx, 52, [8, 15, 7, 18, 10, 16, 6, 13, 9], colors.mountainFar);
  ridge(ctx, 57, [6, 11, 5, 13, 8, 12, 5, 10], colors.mountain);
  ctx.fillStyle = colors.snowShade;
  ctx.beginPath();
  ctx.moveTo(0, 100);
  for (let x = 0; x <= 100; x += 5) ctx.lineTo(x, 58 + Math.sin(x / 11) * 2 + Math.sin(x / 5 + 1));
  ctx.lineTo(100, 100);
  ctx.fill();
}

/** The slab of snow the concert stands on, warmest at the back left where the sun falls. */
export function drawSlab(ctx: CanvasRenderingContext2D) {
  box(
    ctx,
    -REACH,
    -REACH,
    2 * REACH,
    2 * REACH,
    DEPTH,
    colors.snow,
    colors.slab,
    colors.slabShade,
    -DEPTH,
  );
  const back = iso(-REACH, -REACH);
  const front = iso(REACH, REACH);
  const top = ctx.createLinearGradient(back.x - REACH, back.y, front.x + REACH, front.y);
  top.addColorStop(0, colors.snowLit);
  top.addColorStop(0.6, colors.snow);
  top.addColorStop(1, colors.snowShade);
  ctx.fillStyle = top;
  ctx.beginPath();
  for (const [gx, gy] of [
    [-REACH, -REACH],
    [REACH, -REACH],
    [REACH, REACH],
    [-REACH, REACH],
  ] as const) {
    const p = iso(gx, gy);
    ctx.lineTo(p.x, p.y);
  }
  ctx.closePath();
  ctx.fill();
}

/** The pines round the edge of the square, behind the players. */
export function drawPines(ctx: CanvasRenderingContext2D) {
  for (const [gx, gy, h] of [
    [-20, 17, 13],
    [-13, 20, 10],
    [12, -20, 14],
    [20, -14, 11],
  ] as const) {
    const p = iso(gx, gy);
    pine(ctx, p.x, p.y, h);
  }
}

/** Snow drifting gently down through the sunshine, each flake on its own slow sway. */
export function drawSnowfall(ctx: CanvasRenderingContext2D, time: number) {
  ctx.fillStyle = colors.snow;
  for (let n = 0; n < 36; n++) {
    const fall = 9000 + (n % 5) * 1300;
    const y = wrap(time / fall + n * 0.137, 1) * 104 - 2;
    const x = wrap(n * 29.3 + Math.sin(time / 1700 + n) * 3, 100);
    ctx.globalAlpha = 0.65 + (n % 3) * 0.1;
    blob(ctx, x, y, 0.45 + (n % 3) * 0.15, 0.45 + (n % 3) * 0.15);
  }
  ctx.globalAlpha = 1;
}
