/**
 * The words over the scene: the Carlcod.es sign hanging in the sky, how to
 * play at rest, the bugs fixed, the ones that got away and the time left in a
 * round, and the score with "play again" at its end. Its text is the booth's
 * own, drawn with `fillText`.
 */
import { canvasFont, signFont, theme } from '../../../src/northpole/theme';
import { type Ctx, disc, lettering } from './brushes';
import { ROUND } from './bugs';
import { type Game, OVER_HOLD } from './game';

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

/** The booth's sign, hung from two cords in the sky and swaying a little, its name lit in mint. */
export function sign(ctx: Ctx, time: number) {
  ctx.save();
  ctx.translate(26, 4);
  ctx.rotate(0.02 * Math.sin(time / 1_900));
  ctx.strokeStyle = colors.ink;
  ctx.lineWidth = 0.4;
  ctx.beginPath();
  ctx.moveTo(-14, -6);
  ctx.lineTo(-12, 4);
  ctx.moveTo(14, -6);
  ctx.lineTo(12, 4);
  ctx.stroke();
  panel(ctx, -19, 3.5, 38, 13, 0.92);
  ctx.globalAlpha = 0.18 + 0.05 * Math.sin(time / 1_100);
  ctx.fillStyle = colors.mint;
  ctx.beginPath();
  ctx.roundRect(-19.6, 2.9, 39.2, 14.2, 4);
  ctx.fill();
  ctx.globalAlpha = 1;
  panel(ctx, -18.2, 4.3, 36.4, 11.4, 1);
  lettering(ctx, 'Carlcod.es', 0, 9.2, 0.27, signFont('rounded', 26), colors.mint);
  lettering(
    ctx,
    '</> build exciting things',
    0,
    13.6,
    0.12,
    canvasFont('body', 'bold'),
    colors.glow,
  );
  ctx.restore();
}

/** The bugs fixed, the visit's best, the bugs that got away and the time left as a shrinking bar. */
function scoreboard(ctx: Ctx, game: Game, time: number, away: number) {
  panel(ctx, 22, 86, 56, 11);
  disc(ctx, 27, 91, 1.6, colors.mint);
  lettering(
    ctx,
    String(game.score),
    30,
    90.7,
    0.22,
    canvasFont('title', 'bold'),
    colors.glow,
    'left',
  );
  lettering(
    ctx,
    `fixed   best ${String(game.best)}`,
    37,
    91,
    0.16,
    canvasFont('body'),
    colors.snow,
    'left',
  );
  lettering(
    ctx,
    `${String(away)} got away`,
    74,
    91,
    0.16,
    canvasFont('body'),
    colors.berry,
    'right',
  );
  const left = Math.max(0, 1 - (time - game.roundStart) / ROUND);
  ctx.fillStyle = colors.night;
  ctx.fillRect(25, 94.4, 50, 1.2);
  ctx.fillStyle = colors.gold;
  ctx.fillRect(25, 94.4, 50 * left, 1.2);
}

/** The words for the moment the game is in, with `away` bugs got away so far. */
export function hud(ctx: Ctx, game: Game, time: number, away: number) {
  if (game.phase === 'playing') {
    scoreboard(ctx, game, time, away);
    return;
  }
  if (game.phase === 'over') {
    panel(ctx, 18, 38, 64, 22, 0.92);
    const bugs = game.score === 1 ? 'bug' : 'bugs';
    lettering(
      ctx,
      `You fixed ${String(game.score)} ${bugs}!`,
      50,
      43.5,
      0.25,
      canvasFont('body', 'bold'),
      colors.glow,
    );
    lettering(
      ctx,
      `${String(away)} got away. Best this visit: ${String(game.best)}`,
      50,
      49.5,
      0.18,
      canvasFont('body'),
      colors.snow,
    );
    if (time - game.endedAt >= OVER_HOLD)
      lettering(ctx, 'Tap to ship again', 50, 55, 0.2, canvasFont('body', 'bold'), colors.mint);
    return;
  }
  panel(ctx, 10, 89, 80, 8);
  lettering(
    ctx,
    'Tap to play: squash the bugs before they ship!',
    50,
    93,
    0.17,
    canvasFont('body', 'bold'),
    colors.glow,
  );
}
