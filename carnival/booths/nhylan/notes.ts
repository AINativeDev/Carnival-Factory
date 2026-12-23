/**
 * The music in the air: notes drifting up from the ensemble all the time, a
 * stream of them from the penguin the pointer is over, and a burst of them
 * where a tap lands, gold for a perfect beat.
 */
import type { Point } from '../../../src/northpole/diorama';
import { theme } from '../../../src/northpole/theme';
import { blob } from './sky';
import type { Oratorio } from './tempo';

const { colors } = theme;

/** How long a tap's burst of notes lasts, in ms. */
const BURST = 900;

/** One eighth note at (x, y), `k` big, in `colour`, faded to `alpha`. */
function drawNote(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  k: number,
  colour: string,
  alpha: number,
) {
  ctx.globalAlpha = alpha;
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.ellipse(x, y, 1.1 * k, 0.8 * k, -0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(x + 0.75 * k, y - 3.4 * k, 0.35 * k, 3.4 * k);
  ctx.beginPath();
  ctx.moveTo(x + 1.1 * k, y - 3.4 * k);
  ctx.quadraticCurveTo(x + 2.6 * k, y - 2.4 * k, x + 2.2 * k, y - 1.2 * k);
  ctx.lineTo(x + 1.1 * k, y - 2.4 * k);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;
}

const COLOURS = [colors.gold, colors.berry, colors.violet, colors.ink];

/** Notes rising from `from` on a loop, `count` of them, each `every` ms apart, swaying as they go. */
function stream(
  ctx: CanvasRenderingContext2D,
  time: number,
  from: Point,
  count: number,
  every: number,
  k: number,
) {
  const span = count * every;
  for (let n = 0; n < count; n++) {
    const age = (((time + n * every) % span) + span) % span;
    const t = age / span;
    const x = from.x + Math.sin(t * 6 + n * 2.1) * 3 + (n % 3) - 1;
    const y = from.y - t * 30;
    const colour = COLOURS[n % COLOURS.length] ?? colors.gold;
    drawNote(ctx, x, y, k, colour, Math.sin(t * Math.PI) * 0.85);
  }
}

/** The notes drifting up over the ensemble all the time, from `sources`. */
export function drawMusic(
  ctx: CanvasRenderingContext2D,
  time: number,
  sources: readonly Point[],
  swell: number,
) {
  sources.forEach((from, n) => {
    stream(ctx, time + n * 1700, from, 2, 1600 + n * 90, 0.7 + swell * 0.3);
  });
}

/** A quicker stream of notes from the penguin the pointer is over, singing out to it. */
export function drawSolo(ctx: CanvasRenderingContext2D, time: number, from: Point) {
  stream(ctx, time, from, 5, 380, 0.9);
}

/** A burst of notes spreading from where the last tap landed: gold for perfect, fewer when off the beat. */
export function drawBurst(ctx: CanvasRenderingContext2D, show: Oratorio, time: number) {
  const { verdict } = show;
  if (!verdict || time - verdict.at > BURST) return;
  const t = (time - verdict.at) / BURST;
  const count = verdict.kind === 'perfect' ? 8 : verdict.kind === 'good' ? 5 : 3;
  const colour = verdict.kind === 'off' ? colors.slabShade : colors.gold;
  ctx.fillStyle = colors.glow;
  ctx.globalAlpha = 0.4 * (1 - t);
  blob(ctx, verdict.x, verdict.y, 3 + t * 6, 3 + t * 6);
  ctx.globalAlpha = 1;
  for (let n = 0; n < count; n++) {
    const a = (n / count) * Math.PI * 2 + 0.3;
    const x = verdict.x + Math.cos(a) * t * 10;
    const y = verdict.y + Math.sin(a) * t * 7 - t * 4;
    drawNote(ctx, x, y, 0.9, colour, 1 - t);
  }
}
