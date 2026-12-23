/**
 * The words on the booth: its name on a board over the snow, the score and
 * the visit's best with the round's time left, and the line that says what to
 * do: "Tap to catch the churros!" at rest and "Tap to play again" at the end.
 * Every word is the booth's own, drawn with `fillText`.
 */
import { canvasFont, theme } from '../../../src/northpole/theme';
import type { Ctx } from './churro';
import { ROUND } from './flight';
import { type Game, OVER_HOLD } from './game';

const { colors } = theme;

/** Text at (x, y), `scale` times the theme's font size, no wider than `width` in the drawing's units. */
function label(ctx: Ctx, text: string, x: number, y: number, scale: number, width: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillText(text, 0, 0, width / scale);
  ctx.restore();
}

/** A soft dark panel for words to sit on. */
function panel(ctx: Ctx, x: number, y: number, w: number, h: number) {
  ctx.fillStyle = colors.surface;
  ctx.globalAlpha = 0.82;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 3);
  ctx.fill();
  ctx.globalAlpha = 1;
}

/** The line that says what to do now, or nothing mid-round. */
export function hint(game: Game, time: number): string | undefined {
  if (game.phase === 'rest') return 'Tap to catch the churros!';
  if (game.phase === 'playing') return undefined;
  const caught = `${String(game.score)} caught!`;
  return time - game.endedAt < OVER_HOLD ? caught : `${caught} Tap to play again`;
}

/** The seconds a round has left at `time`, rounded up. */
export function secondsLeft(game: Game, time: number): number {
  return Math.max(0, Math.ceil((game.roundStart + ROUND - time) / 1_000));
}

/** The booth's name at rest, or the score, the best and the time left; and the hint at the foot. */
export function hud(ctx: Ctx, game: Game, time: number) {
  ctx.font = canvasFont('title', 'bold');
  ctx.textBaseline = 'middle';
  if (game.phase === 'rest') {
    panel(ctx, 3, 3, 40, 9);
    ctx.textAlign = 'left';
    ctx.fillStyle = colors.glow;
    label(ctx, 'Churros Booth', 6, 7.8, 0.17, 34);
  } else {
    panel(ctx, 3, 3, 46, 9);
    ctx.textAlign = 'left';
    ctx.fillStyle = colors.glow;
    label(ctx, `Churros ${String(game.score)}`, 6, 7.8, 0.17, 22);
    ctx.fillStyle = colors.snow;
    label(ctx, `best ${String(game.best)}`, 30, 7.8, 0.13, 17);
    if (game.phase === 'playing') {
      panel(ctx, 82, 3, 15, 9);
      ctx.textAlign = 'center';
      ctx.fillStyle = colors.snow;
      label(ctx, `${String(secondsLeft(game, time))}s`, 89.5, 7.8, 0.17, 12);
    }
  }
  const line = hint(game, time);
  if (line === undefined) return;
  panel(ctx, 14, 87, 72, 10);
  ctx.textAlign = 'center';
  ctx.fillStyle = colors.glow;
  label(ctx, line, 50, 92.2, 0.15, 68);
}
