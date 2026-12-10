/**
 * The words over the scene: how to play at rest, the score and the time left
 * in a round, and the score with "play again" at its end. Its text is the
 * booth's own, drawn with `fillText`.
 */
import { canvasFont, theme } from '../../../src/northpole/theme';
import { type Ctx, lettering } from './brushes';
import { apple } from './candy';
import { type Game, OVER_HOLD, ROUND } from './game';

const { colors } = theme;

/** A dark, rounded panel for words to sit on, so they read over the snow and sky. */
function panel(ctx: Ctx, x: number, y: number, w: number, h: number, alpha = 0.82) {
  ctx.fillStyle = colors.surface;
  ctx.globalAlpha = alpha;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, Math.min(4, h / 2));
  ctx.fill();
  ctx.globalAlpha = 1;
}

/** The candy apples served so far, the visit's best and the time left as a shrinking golden bar. */
function scoreboard(ctx: Ctx, game: Game, time: number) {
  panel(ctx, 30, 86, 40, 11);
  apple(ctx, 35, 91.5, 2, 'red', time, 1, true);
  ctx.save();
  ctx.translate(39, 90.6);
  ctx.scale(0.2, 0.2);
  ctx.font = canvasFont('title', 'bold');
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = colors.glow;
  ctx.fillText(String(game.score), 0, 0, 60);
  ctx.font = canvasFont('body');
  ctx.fillStyle = colors.snow;
  ctx.fillText(`best ${String(game.best)}`, 60, 2, 90);
  ctx.restore();
  const left = Math.max(0, 1 - (time - game.roundStart) / ROUND);
  ctx.fillStyle = colors.night;
  ctx.fillRect(33, 94.4, 34, 1.2);
  ctx.fillStyle = colors.gold;
  ctx.fillRect(33, 94.4, 34 * left, 1.2);
}

/** The words for the moment the game is in. */
export function hud(ctx: Ctx, game: Game, time: number) {
  if (game.phase === 'playing') {
    scoreboard(ctx, game, time);
    return;
  }
  if (game.phase === 'over') {
    panel(ctx, 20, 38, 60, 22, 0.9);
    const apples = game.score === 1 ? 'candy apple' : 'candy apples';
    lettering(
      ctx,
      `You served ${String(game.score)} ${apples}!`,
      50,
      44,
      0.24,
      canvasFont('body', 'bold'),
      colors.glow,
    );
    lettering(
      ctx,
      `Best this visit: ${String(game.best)}`,
      50,
      49.5,
      0.2,
      canvasFont('body'),
      colors.snow,
    );
    if (time - game.endedAt >= OVER_HOLD)
      lettering(ctx, 'Tap to play again', 50, 55, 0.2, canvasFont('body', 'bold'), colors.mint);
    return;
  }
  panel(ctx, 12, 89, 76, 8);
  lettering(
    ctx,
    'Tap to play: pick the apple each guest wants!',
    50,
    93,
    0.17,
    canvasFont('body', 'bold'),
    colors.glow,
  );
}
