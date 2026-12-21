/**
 * The words on the booth: its hanging sign, the orders served and the visit's
 * best in the corner, a hint at the foot saying what to tap next, and the
 * panel at the end of a round. All drawn with `fillText` in the theme's fonts.
 */
import { canvasFont, signFont, theme } from '../../../src/northpole/theme';
import { type Game, ORDERS } from './game';
import { star } from './mugs';

const { colors } = theme;

/** Writes `words` at (x, y), `tall` units high, no wider than `wide` units. */
function words(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  tall: number,
  wide: number,
) {
  const k = tall / 32;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(k, k);
  ctx.fillText(text, 0, 0, wide / k);
  ctx.restore();
}

function panel(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  ctx.fillStyle = colors.surface;
  ctx.globalAlpha = 0.85;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 3);
  ctx.fill();
  ctx.globalAlpha = 1;
}

/** Seconds, to a tenth, for a round's time. */
export function seconds(ms: number): string {
  return `${(ms / 1000).toFixed(1)} s`;
}

/** The booth's name on a carved board hanging from two cords, swinging gently. */
export function drawSign(ctx: CanvasRenderingContext2D, time: number) {
  ctx.save();
  ctx.translate(25, 0);
  ctx.rotate(Math.sin(time / 1700) * 0.025);
  ctx.strokeStyle = colors.ink;
  ctx.lineWidth = 0.4;
  ctx.beginPath();
  ctx.moveTo(-14, 0);
  ctx.lineTo(-14, 4);
  ctx.moveTo(14, 0);
  ctx.lineTo(14, 4);
  ctx.stroke();
  ctx.fillStyle = colors.cocoa;
  ctx.beginPath();
  ctx.roundRect(-20, 3.6, 40, 15, 3);
  ctx.fill();
  ctx.fillStyle = colors.wood;
  ctx.beginPath();
  ctx.roundRect(-19, 4.4, 38, 13.4, 2.4);
  ctx.fill();
  ctx.fillStyle = colors.snowLit;
  ctx.beginPath();
  ctx.ellipse(-8, 4.4, 11, 1.4, 0, Math.PI, 0);
  ctx.ellipse(9, 4.4, 9, 1.1, 0, Math.PI, 0);
  ctx.fill();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = signFont('serif', 32, true, true);
  ctx.fillStyle = colors.glow;
  words(ctx, 'Margarete’s', 0, 8.6, 5, 34);
  ctx.font = signFont('serif', 32);
  ctx.fillStyle = colors.cream;
  words(ctx, 'Milk Mugs', 0, 14.2, 5.4, 34);
  ctx.restore();
}

/** The orders served this round as stars, and the visit's fastest round. */
export function drawScore(ctx: CanvasRenderingContext2D, game: Game) {
  panel(ctx, 70, 3, 27, 12);
  for (let n = 0; n < ORDERS; n++) {
    ctx.fillStyle = n < game.served ? colors.gold : colors.slabShade;
    star(ctx, 76 + n * 6, 7.2, 2.4);
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = canvasFont('title', 'bold');
  ctx.fillStyle = colors.snow;
  words(ctx, game.best === null ? 'best: none yet' : `best ${seconds(game.best)}`, 83.5, 12, 3, 24);
}

/** What to tap next, at the foot of the drawing. */
export function hintFor(game: Game): string {
  if (game.phase === 'idle') return 'Tap the mug in the bubble to serve!';
  if (game.chosen === null) return 'Tap the mug the customer wants';
  return 'Now tap the flavour they asked for';
}

/** The hint in a pill at the foot, or the end-of-round panel in the middle. */
export function drawHint(ctx: CanvasRenderingContext2D, game: Game, time: number) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (game.phase === 'done') {
    // Low on the snow, so the children stay in view dancing for joy.
    panel(ctx, 10, 84, 80, 14);
    ctx.font = canvasFont('title', 'bold');
    ctx.fillStyle = colors.glow;
    const round = game.finishedAt - game.startedAt;
    words(ctx, `All three served in ${seconds(round)}!`, 50, 88.6, 4.6, 74);
    ctx.fillStyle = colors.mint;
    words(ctx, 'Tap to serve again', 50, 94.4, 3.6, 74);
    return;
  }
  const pulse = game.phase === 'idle' ? 0.85 + 0.15 * Math.sin(time / 700) : 1;
  panel(ctx, 14, 91, 72, 7);
  ctx.globalAlpha = pulse;
  ctx.font = canvasFont('title', 'bold');
  ctx.fillStyle = colors.glow;
  words(ctx, hintFor(game), 50, 94.6, 3.8, 68);
  ctx.globalAlpha = 1;
}
