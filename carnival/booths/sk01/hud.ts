/**
 * The words over the scene: the board with the stars and the visit's best,
 * a mug for each cup of the round, the hint at the foot, the verdict that
 * rises off each cup, and the card at the end of a round. All its text is
 * the booth's own, drawn with `fillText`.
 */
import { canvasFont, theme } from '../../../src/northpole/theme';
import { type Ctx, letter, panel } from './brush';
import { CUPS, OVER_WAIT, pointsFor, type Game, type Verdict } from './pour';

const { colors } = theme;

/** How long, in ms, a cup's verdict rises off it. */
const RISE = 1_000;

/** What a verdict says over the cup, and in which colour. */
export function sayingFor(verdict: Verdict) {
  switch (verdict) {
    case 'perfect':
      return { text: 'Perfect!', color: colors.gold };
    case 'great':
      return { text: 'Great!', color: colors.mint };
    case 'good':
      return { text: 'Good', color: colors.cream };
    case 'short':
      return { text: 'Too little', color: colors.snowShade };
    case 'over':
      return { text: 'Too much', color: colors.snowShade };
    default:
      return { text: 'Spilled!', color: colors.horizon };
  }
}

/** The colour of a cup's mug on the board: the colour of what it says, or a dim one while unpoured. */
const cupColour = (verdict: Verdict | undefined) =>
  verdict ? sayingFor(verdict).color : colors.slabShade;

/** The hint at the foot of the square, for what a tap does now. */
export function hintFor(game: Game, time: number): string | undefined {
  if (game.mode === 'rest') return 'Tap to pour your own!';
  if (game.mode === 'over')
    return time - game.overAt >= OVER_WAIT ? 'Tap to pour again' : undefined;
  return game.stoppedAt === null ? 'Tap to stop at the gold line' : undefined;
}

/** The board in the corner: the round's stars and the visit's best, or the game's name at rest. */
function board(ctx: Ctx, game: Game) {
  panel(ctx, 3, 3, 34, 15, colors.surface, 0.82);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = canvasFont('title', 'bold');
  ctx.fillStyle = colors.glow;
  if (game.mode === 'rest') letter(ctx, 'Perfect Pour', 5.5, 8, 0.15, 29);
  else letter(ctx, `★ ${String(game.score)}`, 5.5, 8, 0.17, 14);
  ctx.font = canvasFont('small', 'bold');
  ctx.fillStyle = colors.snow;
  if (game.mode === 'rest') {
    letter(ctx, 'Stop each pour on the gold line', 5.5, 14, 0.2, 29);
    return;
  }
  letter(ctx, `best ${String(game.best)}`, 21, 8.3, 0.24, 15);
  for (let n = 0; n < CUPS; n++) {
    const verdict = game.served.at(n);
    const x = 6 + n * 5;
    panel(ctx, x - 1.6, 12, 3.2, 3.6, cupColour(verdict), verdict ? 1 : 0.4);
    if (!verdict && game.mode === 'play' && n === game.cup)
      panel(ctx, x - 1.6, 12, 3.2, 3.6, colors.glow, 0.8);
  }
}

/** The verdict rising off the cup just poured, from (x, y). */
function verdictPop(ctx: Ctx, game: Game, time: number, x: number, y: number) {
  if (game.stoppedAt === null || game.verdict === null || game.mode === 'over') return;
  const age = time - game.stoppedAt;
  if (age > RISE) return;
  const saying = sayingFor(game.verdict);
  const points = game.mode === 'play' ? pointsFor(game.verdict) : 0;
  const text = points > 0 ? `${saying.text} +${String(points)}` : saying.text;
  const rise = y - (age / RISE) * 5;
  const fade = Math.min(1, 2 * (1 - age / RISE));
  panel(ctx, x - 13, rise - 3.6, 26, 7.2, colors.surface, fade * 0.85);
  ctx.globalAlpha = fade;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = canvasFont('title', 'bold');
  ctx.fillStyle = saying.color;
  letter(ctx, text, x, rise, 0.15, 24);
  ctx.globalAlpha = 1;
}

/** The hint at the foot, breathing gently so it reads as something to do. */
function hint(ctx: Ctx, game: Game, time: number) {
  const text = hintFor(game, time);
  if (!text) return;
  panel(ctx, 18, 89, 64, 8, colors.surface, 0.8);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = canvasFont('body', 'bold');
  ctx.fillStyle = colors.glow;
  ctx.globalAlpha = 0.85 + 0.15 * Math.sin(time / 500);
  letter(ctx, text, 50, 93.2, 0.24, 60);
  ctx.globalAlpha = 1;
}

/** The card at a round's end: its stars out of the most there are, and the visit's best. */
function card(ctx: Ctx, game: Game, time: number) {
  if (game.mode !== 'over') return;
  const fade = Math.min(1, (time - game.overAt) / 400);
  ctx.globalAlpha = fade;
  panel(ctx, 20, 30, 60, 30, colors.surface, 0.9 * fade);
  ctx.globalAlpha = fade;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = canvasFont('title', 'bold');
  ctx.fillStyle = colors.glow;
  letter(ctx, 'Round over!', 50, 37, 0.18, 54);
  ctx.fillStyle = colors.snow;
  letter(ctx, `★ ${String(game.score)} of ${String(CUPS * pointsFor('perfect'))}`, 50, 46, 0.2, 54);
  ctx.font = canvasFont('body', 'bold');
  const record = game.score >= game.best && game.score > 0;
  ctx.fillStyle = record ? colors.gold : colors.muted;
  letter(ctx, record ? 'Your best this visit!' : `Best ${String(game.best)}`, 50, 54, 0.24, 54);
  ctx.globalAlpha = 1;
}

/** Everything over the scene at `time`, the verdict rising from (x, y). */
export function hud(ctx: Ctx, game: Game, time: number, x: number, y: number) {
  board(ctx, game);
  verdictPop(ctx, game, time, x, y);
  card(ctx, game, time);
  hint(ctx, game, time);
}
