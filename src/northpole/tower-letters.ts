/**
 * The Factory tower's letters down its front, a green neon sign (issue #337):
 * each letter a Tessl-green tube on a dark backing, glowing wide and tight,
 * with a thin pale core along it. Each flickers softly, now and then the
 * fourth buzzes and dims for a moment, and when the snow globe bursts a bright
 * chase runs down the sign from the first letter to the last. Lit from `time`
 * and the burst's age only.
 */
import { onFace, type Face } from './faces';
import { canvasFont, theme } from './theme';

const { colors } = theme;

/** How long the chase takes to pass each letter, in milliseconds, and which letter buzzes. */
export const NEON = { chase: 260, buzzes: 3 };

/** How bright the chase makes letter `n`, `age` into the burst: a peak passing each letter in turn. */
export function chaseOf(n: number, age: number | undefined) {
  if (age === undefined) return 0;
  return Math.max(0, 1 - Math.abs(age / NEON.chase - n - 1));
}

/** How lit letter `n` is at `time`, from 0 to 1: a soft flicker, a buzz now and then, and the chase. */
export function letterLit(n: number, time: number, chase: number) {
  const buzzing = n === NEON.buzzes && Math.sin(time / 2300) > 0.97 && Math.sin(time / 37) > 0;
  const buzz = buzzing ? 0.35 : 1;
  return Math.min(1, (0.85 + 0.15 * Math.sin(time / 90 + n * 1.7)) * buzz + chase);
}

/** The tower's letters down its `face`, from `from` up to `to`, one above another. */
export function neonLetters(
  ctx: CanvasRenderingContext2D,
  word: string,
  face: Face,
  from: number,
  to: number,
  time: number,
  burst: number | undefined,
) {
  const shown = Array.from(word);
  const step = (to - from) / shown.length;
  ctx.font = canvasFont('title', 'bold');
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  shown.forEach((letter, n) => {
    const at = onFace(face, 0.5, to - step * (n + 0.5), 0.02);
    const chase = chaseOf(n, burst);
    const lit = letterLit(n, time, chase);
    ctx.save();
    // The dark backing the tubes are fixed to.
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = colors.night;
    ctx.fillText(letter, at.x + 1.5, at.y + 1.5);
    // The tube's glow, a wide pass and a tight one, wider in the chase.
    ctx.globalAlpha = lit;
    ctx.shadowColor = colors.tessl;
    ctx.fillStyle = colors.tessl;
    for (const blur of [18 + chase * 14, 8]) {
      ctx.shadowBlur = blur;
      ctx.fillText(letter, at.x, at.y);
    }
    // The pale core along the tube.
    ctx.shadowBlur = 0;
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = colors.snowLit;
    ctx.globalAlpha = lit * 0.8;
    ctx.strokeText(letter, at.x, at.y);
    ctx.restore();
  });
}
