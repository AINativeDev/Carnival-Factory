/**
 * Midtown at night behind the plaza: a darker sky over the dusk, the tall
 * stepped tower at the back with its lit windows, its neighbours either side,
 * and snow drifting down over everything.
 */
import { theme } from '../../../src/northpole/theme';

const { colors } = theme;

/** The towers behind the plaza: their left edge, width, top and a step part way up. */
const TOWERS: readonly (readonly [x: number, w: number, peak: number, step: number])[] = [
  [2, 13, 22, 0],
  [14, 10, 30, 0],
  [70, 11, 26, 4],
  [83, 15, 18, 0],
  [36, 28, 3, 6],
];

/** Where the slab's back edges are on screen at `x`: the towers stand on them. */
const backEdge = (x: number) => 44 + Math.abs(x - 50) / 2;

/** A steady scatter from 0 to 1, so the windows look lived in rather than ruled. */
const scatter = (n: number) => {
  const s = Math.sin(n * 78.233) * 12543.97;
  return s - Math.floor(s);
};

/** The night sky over the dusk the diorama painted: deep blue at the top, the dusk low down. */
function nightSky(ctx: CanvasRenderingContext2D) {
  const sky = ctx.createLinearGradient(0, 0, 0, 60);
  sky.addColorStop(0, colors.night);
  sky.addColorStop(0.6, colors.dusk);
  sky.addColorStop(1, colors.duskLow);
  ctx.fillStyle = sky;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(100, 0);
  ctx.lineTo(100, 70);
  ctx.lineTo(94, 66);
  ctx.lineTo(50, 44);
  ctx.lineTo(6, 66);
  ctx.lineTo(0, 70);
  ctx.closePath();
  ctx.fill();
}

/** One tower, lit a little on its left face, with rows of warm windows. */
function tower(
  ctx: CanvasRenderingContext2D,
  x: number,
  w: number,
  peak: number,
  step: number,
  n: number,
) {
  const foot = Math.max(backEdge(x), backEdge(x + w));
  ctx.fillStyle = colors.mountain;
  ctx.fillRect(x, peak + step, w, foot - peak - step);
  if (step > 0) ctx.fillRect(x + w * 0.2, peak, w * 0.6, step + 0.1);
  ctx.fillStyle = colors.shadow;
  ctx.globalAlpha = 0.45;
  ctx.fillRect(x + w * 0.62, peak + step, w * 0.38, foot - peak - step);
  ctx.globalAlpha = 1;
  for (let row = peak + step + 2; row < foot - 2; row += 2.6) {
    for (let col = x + 1.2; col < x + w - 1.2; col += 2.2) {
      const k = n * 997 + Math.round(row * 13 + col * 7);
      if (scatter(k) < 0.55) continue;
      ctx.fillStyle = scatter(k + 1) < 0.5 ? colors.lantern : colors.glow;
      ctx.globalAlpha = 0.35 + scatter(k + 2) * 0.45;
      ctx.fillRect(col, row, 0.9, 1.2);
    }
  }
  ctx.globalAlpha = 1;
}

/** The sky and the towers, behind everything else. */
export function drawSkyline(ctx: CanvasRenderingContext2D) {
  nightSky(ctx);
  TOWERS.forEach(([x, w, peak, step], n) => {
    tower(ctx, x, w, peak, step, n);
  });
}

/** Snow drifting down across the square at `time`, flake by flake, never in step. */
export function drawSnowfall(ctx: CanvasRenderingContext2D, time: number) {
  ctx.fillStyle = colors.snow;
  for (let n = 0; n < 36; n++) {
    const fall = 9 + scatter(n) * 8;
    const y = ((scatter(n + 50) * 110 + (time / 1000) * fall) % 110) - 5;
    const x = (scatter(n + 90) * 100 + Math.sin(time / 1700 + n) * 2.5 + 100) % 100;
    ctx.globalAlpha = 0.45 + scatter(n + 7) * 0.4;
    ctx.beginPath();
    ctx.arc(x, y, 0.35 + scatter(n + 3) * 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}
