/**
 * The words over the cave: the carved ice sign with the booth's name, how to
 * play at rest, the score, the elf's hearts and the time left in a round, and
 * how it went with "play again" at its end. Its text is the booth's own,
 * drawn with `fillText`.
 */
import { canvasFont, signFont, theme } from '../../../src/northpole/theme';
import { type Ctx, disc, face, lettering, panel, pts } from './brushes';
import { OVER_HOLD } from './game';
import { type Game, HEARTS, ROUND } from './round';

const { colors } = theme;

/** The carved ice sign hanging from the ceiling with the booth's name, swaying gently. */
export function sign(ctx: Ctx, time: number) {
  const sway = Math.sin(time / 1_800) * 0.02;
  ctx.save();
  ctx.translate(50, 12);
  ctx.rotate(sway);
  ctx.translate(-50, -12);
  ctx.strokeStyle = colors.snowShade;
  ctx.lineWidth = 0.4;
  ctx.beginPath();
  ctx.moveTo(34, 12);
  ctx.lineTo(34, 18);
  ctx.moveTo(66, 12);
  ctx.lineTo(66, 18);
  ctx.stroke();
  panel(ctx, 27, 17.5, 46, 9, colors.surface, 0.92);
  ctx.strokeStyle = colors.ice;
  ctx.lineWidth = 0.5;
  ctx.beginPath();
  ctx.roundRect(27.6, 18.1, 44.8, 7.8, 3);
  ctx.stroke();
  face(ctx, colors.snow, pts(27.5, 18.3, 30, 16.9, 70, 16.9, 72.5, 18.3, 60, 18.9, 40, 18.9));
  lettering(
    ctx,
    'Icicle Invaders',
    50,
    22.3,
    0.22,
    signFont('serif', 28, true, true),
    colors.glow,
    42,
  );
  ctx.restore();
}

/** One heart for each the elf has left, the lost ones as faint outlines. */
function hearts(ctx: Ctx, left: number, x: number, y: number) {
  for (let n = 0; n < HEARTS; n++) {
    const hx = x + n * 4.2;
    const full = n < left;
    const colour = full ? colors.berry : colors.muted;
    const alpha = full ? 1 : 0.35;
    disc(ctx, hx - 0.8, y - 0.4, 1, colour, alpha);
    disc(ctx, hx + 0.8, y - 0.4, 1, colour, alpha);
    face(ctx, colour, pts(hx - 1.8, y - 0.1, hx + 1.8, y - 0.1, hx, y + 1.9), alpha);
  }
}

/** The icicles shattered, the visit's best, the hearts left and the time left as a shrinking golden bar. */
function scoreboard(ctx: Ctx, game: Game, time: number) {
  panel(ctx, 22, 89, 56, 9.5, colors.surface);
  disc(ctx, 26.5, 93, 1.6, colors.snow);
  disc(ctx, 27, 93.5, 1, colors.snowShade, 0.7);
  ctx.save();
  ctx.translate(30, 92.6);
  ctx.scale(0.2, 0.2);
  ctx.font = canvasFont('title', 'bold');
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = colors.glow;
  ctx.fillText(String(game.score), 0, 0, 60);
  ctx.font = canvasFont('body');
  ctx.fillStyle = colors.snow;
  ctx.fillText(`best ${String(game.best)}`, 55, 2, 90);
  ctx.restore();
  hearts(ctx, game.hearts, 64, 92.4);
  const left = Math.max(0, 1 - (time - game.roundStart) / ROUND);
  ctx.fillStyle = colors.night;
  ctx.fillRect(25, 96.2, 50, 1);
  ctx.fillStyle = colors.gold;
  ctx.fillRect(25, 96.2, 50 * left, 1);
}

/** How the round went, and "play again" once a moment has passed. */
function ending(ctx: Ctx, game: Game, time: number) {
  panel(ctx, 18, 38, 64, 23, colors.surface, 0.92);
  const madeIt = game.hearts > 0;
  const title = madeIt ? 'You made it through the cave!' : 'Bonk! The icicles got you';
  lettering(
    ctx,
    title,
    50,
    43.5,
    0.21,
    canvasFont('body', 'bold'),
    madeIt ? colors.mint : colors.glow,
  );
  const icicles = game.score === 1 ? 'icicle' : 'icicles';
  lettering(
    ctx,
    `${String(game.score)} ${icicles} shattered`,
    50,
    49,
    0.22,
    canvasFont('body', 'bold'),
    colors.snow,
  );
  lettering(
    ctx,
    `Best this visit: ${String(game.best)}`,
    50,
    53.5,
    0.18,
    canvasFont('body'),
    colors.muted,
  );
  if (time - game.endedAt >= OVER_HOLD)
    lettering(ctx, 'Tap to play again', 50, 58, 0.2, canvasFont('body', 'bold'), colors.gold);
}

/** The words for the moment the game is in. */
export function hud(ctx: Ctx, game: Game, time: number) {
  if (game.phase === 'playing') {
    scoreboard(ctx, game, time);
    return;
  }
  if (game.phase === 'over') {
    ending(ctx, game, time);
    return;
  }
  panel(ctx, 10, 88.5, 80, 10, colors.surface);
  lettering(
    ctx,
    'Tap to play: shatter the icicles!',
    50,
    91.8,
    0.19,
    canvasFont('body', 'bold'),
    colors.glow,
  );
  lettering(
    ctx,
    'Point low to run, hide behind the ice rocks',
    50,
    95.6,
    0.15,
    canvasFont('body'),
    colors.snow,
  );
}
