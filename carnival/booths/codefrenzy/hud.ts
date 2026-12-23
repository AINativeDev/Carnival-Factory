/**
 * The words over the scene: how to play at rest, the order wanted, the mugs
 * served and the time left in a round, what each tap did, and the score with
 * "play again" at its end. All of it is the booth's own text, drawn with
 * `fillText`, kept inside the square's edges.
 */
import { canvasFont, signFont, theme } from '../../../src/northpole/theme';
import { type Ctx, heart, lettering, star } from './brushes';
import { mug } from './mug';
import { type Game, orderOf, OVER_HOLD, ROUND, SERVE_LIFE } from './game';
import { flavourOf } from './menu';

const { colors } = theme;

/** A dark, rounded panel for words to sit on, so they read over the snow and sky. */
function panel(ctx: Ctx, x: number, y: number, w: number, h: number, alpha = 0.84) {
  ctx.fillStyle = colors.surface;
  ctx.globalAlpha = alpha;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, Math.min(3, h / 2));
  ctx.fill();
  ctx.globalAlpha = 1;
}

/** The order wanted, as a mug and its name, and the mugs served, the best and the time left. */
function orderBar(ctx: Ctx, game: Game, time: number) {
  const wanted = flavourOf(orderOf(game.orders));
  panel(ctx, 3, 86, 94, 11.5);
  mug(ctx, { x: 8.4, y: 88.6 }, wanted.colour, time);
  lettering(ctx, 'Order up:', { x: 21, y: 89.6 }, 0.15, canvasFont('body'), colors.muted, 16);
  lettering(ctx, wanted.name, { x: 24, y: 93.6 }, 0.2, signFont('rounded', 24), colors.glow, 26);
  heart(ctx, 63, 91.4, 1.6, colors.berry);
  lettering(
    ctx,
    String(game.score),
    { x: 69, y: 91.6 },
    0.3,
    signFont('rounded', 24),
    colors.glow,
    10,
  );
  lettering(
    ctx,
    `best ${String(game.best)}`,
    { x: 85, y: 89.8 },
    0.15,
    canvasFont('body'),
    colors.snow,
    18,
  );
  const left = Math.max(0, 1 - (time - game.roundStart) / ROUND);
  ctx.fillStyle = colors.night;
  ctx.fillRect(76, 93.2, 18, 1.4);
  ctx.fillStyle = colors.gold;
  ctx.fillRect(76, 93.2, 18 * left, 1.4);
}

/** What each tap did, rising from where it landed: hearts and "+1" for a mug served, a puzzled word for a mix-up. */
function serves(ctx: Ctx, game: Game, time: number) {
  for (const serve of game.serves) {
    const p = (time - serve.at) / SERVE_LIFE;
    const x = Math.min(88, Math.max(12, serve.x));
    const y = Math.min(80, Math.max(16, serve.y)) - p * 10;
    ctx.globalAlpha = 1 - p;
    if (serve.right) {
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * Math.PI * 2 + p * 2;
        heart(
          ctx,
          x + Math.cos(a) * (2 + p * 7),
          y + Math.sin(a) * (2 + p * 5),
          1.1,
          k % 2 ? colors.berry : colors.gold,
          1 - p,
        );
      }
      ctx.globalAlpha = 1 - p;
      lettering(ctx, '+1', { x, y: y - 4 }, 0.3, signFont('rounded', 24), colors.glow, 12);
    } else {
      star(ctx, x - 5, y - 4, 1.4, colors.ice, p * 3, 4);
      ctx.globalAlpha = 1 - p;
      lettering(
        ctx,
        `Oops, that's ${flavourOf(serve.cauldron).tag}!`,
        { x, y: y - 4 },
        0.18,
        signFont('rounded', 22),
        colors.snow,
        30,
      );
    }
    ctx.globalAlpha = 1;
  }
}

/** The words for the moment the game is in. */
export function hud(ctx: Ctx, game: Game, time: number) {
  if (game.phase === 'playing') {
    orderBar(ctx, game, time);
    serves(ctx, game, time);
    return;
  }
  if (game.phase === 'over') {
    panel(ctx, 18, 36, 64, 24, 0.92);
    const mugs = game.score === 1 ? 'mug' : 'mugs';
    lettering(
      ctx,
      `You served ${String(game.score)} ${mugs}!`,
      { x: 50, y: 42.5 },
      0.24,
      canvasFont('body', 'bold'),
      colors.glow,
      58,
    );
    lettering(
      ctx,
      `Best this visit: ${String(game.best)}`,
      { x: 50, y: 48.5 },
      0.2,
      canvasFont('body'),
      colors.snow,
      58,
    );
    if (time - game.endedAt >= OVER_HOLD)
      lettering(
        ctx,
        'Tap to play again',
        { x: 50, y: 54.5 },
        0.2,
        canvasFont('body', 'bold'),
        colors.mint,
        58,
      );
    return;
  }
  panel(ctx, 8, 88.5, 84, 8.5);
  lettering(
    ctx,
    'Tap to help the cats fill each order!',
    { x: 50, y: 92.8 },
    0.18,
    canvasFont('body', 'bold'),
    colors.glow,
    80,
  );
}
