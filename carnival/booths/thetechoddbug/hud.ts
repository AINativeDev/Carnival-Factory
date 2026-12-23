/**
 * What the booth says on top of the harbour: its name and "tap to guide the
 * penguins home" while nobody plays, the score, the best of the visit, the
 * night left and the flare's readiness during a round, and the dawn's card at
 * its end. Its text is the booth's own, drawn with `fillText`.
 */
import { canvasFont, theme } from '../../../src/northpole/theme';
import { AGAIN, type Game, ROUND } from './game';
import { FLARE, flareReady } from './harbour';

const { colors } = theme;

/** How long the how-to-play line shows at the start of a round, in ms. */
const HOW_TO = 5_000;

/** Text at (x, y) in the theme's font, scaled down to the square's 0 to 100 units. */
function label(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, scale: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillText(text, 0, 0, 92 / scale);
  ctx.restore();
}

/** A soft dark panel for text to sit on. */
function panel(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  ctx.fillStyle = colors.night;
  ctx.globalAlpha = 0.72;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 2.5);
  ctx.fill();
  ctx.globalAlpha = 1;
}

/** The booth's name and the call to play, while nobody is guiding the penguins. */
function invitation(ctx: CanvasRenderingContext2D, time: number) {
  panel(ctx, 24, 2.5, 52, 9);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = canvasFont('title', 'bold');
  ctx.fillStyle = colors.glow;
  label(ctx, 'Lamplight Harbour', 50, 7.2, 0.17);
  panel(ctx, 20, 89, 60, 8);
  ctx.font = canvasFont('body', 'bold');
  ctx.fillStyle = colors.snow;
  ctx.globalAlpha = 0.8 + 0.2 * Math.sin(time / 600);
  label(ctx, 'Tap to guide the penguins home', 50, 93.2, 0.2);
  ctx.globalAlpha = 1;
}

/** The score, the best, the night left and whether a flare is ready, during a round. */
function scoreboard(ctx: CanvasRenderingContext2D, game: Game) {
  panel(ctx, 59, 2.5, 38, 13);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = canvasFont('title', 'bold');
  ctx.fillStyle = colors.glow;
  label(ctx, `★ ${String(game.home)}`, 62.5, 7.6, 0.18);
  ctx.font = canvasFont('small', 'bold');
  ctx.fillStyle = colors.snow;
  label(ctx, 'home', 80, 5.6, 0.22);
  ctx.fillStyle = colors.muted;
  label(ctx, `best ${String(game.best)}`, 80, 9.2, 0.22);
  const left = Math.max(0, 1 - (game.clock - game.start) / ROUND);
  ctx.fillStyle = colors.surface;
  ctx.fillRect(63, 12.2, 24, 1);
  ctx.fillStyle = colors.aurora;
  ctx.fillRect(63, 12.2, 24 * left, 1);
  const ready = flareReady(game.flare, game.clock);
  const charge = game.flare ? Math.min(1, (game.clock - game.flare.at) / FLARE.cooldown) : 1;
  ctx.fillStyle = ready ? colors.gold : colors.slabShade;
  ctx.beginPath();
  ctx.arc(92.5, 12.7, 1.6 * Math.max(0.3, charge), 0, Math.PI * 2);
  ctx.fill();
  if (game.clock - game.start < HOW_TO) {
    panel(ctx, 12, 89, 76, 8);
    ctx.textAlign = 'center';
    ctx.fillStyle = colors.snow;
    ctx.font = canvasFont('body', 'bold');
    label(ctx, 'Hold the light on a bathtub · tap for a flare', 50, 93.2, 0.17);
  }
}

/** The dawn's card: the penguins home, the best of the visit, and the call to sail again. */
function dawnCard(ctx: CanvasRenderingContext2D, game: Game, endedAt: number) {
  panel(ctx, 18, 30, 64, 30);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = canvasFont('title', 'bold');
  ctx.fillStyle = colors.glow;
  label(ctx, 'Dawn!', 50, 37, 0.2);
  ctx.font = canvasFont('body', 'bold');
  ctx.fillStyle = colors.snow;
  const penguins = game.home === 1 ? 'penguin' : 'penguins';
  label(ctx, `${String(game.home)} ${penguins} home`, 50, 44, 0.24);
  ctx.fillStyle = colors.muted;
  label(ctx, `Best this visit: ${String(game.best)}`, 50, 49.5, 0.2);
  if (game.clock - endedAt >= AGAIN) {
    ctx.fillStyle = colors.gold;
    label(ctx, 'Tap to sail again', 50, 55.5, 0.22);
  }
}

/** Everything the booth says on top of the harbour, for the game as it is now. */
export function hud(ctx: CanvasRenderingContext2D, game: Game, time: number) {
  const { endedAt } = game;
  if (endedAt !== null && game.played) dawnCard(ctx, game, endedAt);
  else if (game.played) scoreboard(ctx, game);
  else invitation(ctx, time);
}
