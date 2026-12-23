/**
 * The words over the scene: a card at the top left with the visitor's stout,
 * the catch board at the top right with their count and their biggest fish,
 * the line at the foot that says what to do, a card over the hole naming each
 * catch, and a ring of sparkle where each tap lands.
 */
import { canvasFont, signFont, theme } from '../../../src/northpole/theme';
import { blob, board, type Ctx, lettering, line } from './brushes';
import type { Fish } from './catch';
import { type Game, SHOW, type Tap, TAP_FADE } from './game';
import { catchText, hint } from './hints';
import { BARRELS } from './layout';

const { colors } = theme;

/** The card at the top left: which stout the visitor is drinking, or a nudge to pick one. */
export function stoutCard(ctx: Ctx, stout: number | undefined) {
  board(ctx, 3, 21, 25, 11, colors.wood, colors.cocoa);
  const barrel = stout === undefined ? undefined : BARRELS.at(stout);
  lettering(
    ctx,
    'Your stout',
    { x: 15.5, y: 24.3 },
    0.15,
    signFont('rounded', 14),
    colors.glow,
    22,
  );
  const name = barrel ? barrel.name : 'Tap a barrel!';
  lettering(ctx, name, { x: 15.5, y: 28.3 }, 0.21, signFont('slab', 14), colors.cream, 22);
  // The chosen barrel's colour underlines its name, as its band does on the barrel.
  if (barrel) line(ctx, { x: 7, y: 30.4 }, { x: 24, y: 30.4 }, barrel.band, 0.6);
}

/** The catch board at the top right: how many fish this visit, and the biggest. */
export function catchBoard(ctx: Ctx, caught: number, best: Fish | undefined) {
  ctx.fillStyle = colors.cocoa;
  ctx.beginPath();
  ctx.roundRect(71, 21, 26, 15, 1.2);
  ctx.fill();
  ctx.fillStyle = colors.ink;
  ctx.beginPath();
  ctx.roundRect(72, 22, 24, 13, 0.8);
  ctx.fill();
  const chalk = signFont('rounded', 14);
  lettering(ctx, 'Catch board', { x: 84, y: 24.4 }, 0.15, chalk, colors.gold, 22);
  lettering(ctx, `${String(caught)} caught`, { x: 84, y: 28.4 }, 0.26, chalk, colors.cream, 22);
  lettering(ctx, `Best: ${catchText(best)}`, { x: 84, y: 32.4 }, 0.13, chalk, colors.muted, 22);
}

/** The line at the foot of the square, saying what to do now. */
export function footer(ctx: Ctx, game: Game, time: number) {
  ctx.fillStyle = colors.surface;
  ctx.globalAlpha = 0.84;
  ctx.beginPath();
  ctx.roundRect(15, 91.5, 70, 7, 3.5);
  ctx.fill();
  ctx.globalAlpha = 1;
  lettering(
    ctx,
    hint(game, time),
    { x: 50, y: 95.1 },
    0.21,
    canvasFont('small', 'bold'),
    colors.glow,
    66,
  );
}

/** How far a card over the hole has risen, and how faded it is, `age` ms after the catch. */
export function callout(age: number): { rise: number; alpha: number } | undefined {
  if (age < 0 || age > SHOW) return undefined;
  const fade = age > SHOW - 600 ? (SHOW - age) / 600 : 1;
  return { rise: Math.min(1, age / 400) * 3, alpha: fade };
}

/** Where the card naming a catch stands: in the sky between the stout card and the catch board. */
const CARD = { x: 50, y: 29 };

/** A card naming the fish just landed, rising in and fading out; a trophy gets a gold card. */
export function catchCard(ctx: Ctx, fish: Fish, age: number) {
  const shown = callout(age);
  if (!shown) return;
  const y = CARD.y - shown.rise;
  const { x } = CARD;
  ctx.globalAlpha = shown.alpha * 0.95;
  ctx.fillStyle = fish.trophy ? colors.gold : colors.cream;
  ctx.beginPath();
  ctx.roundRect(x - 15, y - 3.6, 30, 7.6, 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  const title = fish.trophy ? 'Trophy!' : 'Fish on the ice!';
  lettering(ctx, title, { x, y: y - 1.5 }, 0.13, canvasFont('small', 'bold'), colors.berry, 24);
  lettering(ctx, catchText(fish), { x, y: y + 1.9 }, 0.2, signFont('serif', 16), colors.ink, 24);
}

/** A ring of sparkle spreading from where each tap landed, fading as it goes. */
export function sparkles(ctx: Ctx, taps: readonly Tap[], time: number) {
  for (const tap of taps) {
    const age = (time - tap.at) / TAP_FADE;
    if (age < 0 || age > 1) continue;
    ctx.strokeStyle = colors.glow;
    ctx.lineWidth = 0.45;
    ctx.globalAlpha = 1 - age;
    ctx.beginPath();
    ctx.arc(tap.x, tap.y, 1 + age * 4.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2 + age;
      const r = 2 + age * 5.5;
      blob(
        ctx,
        tap.x + Math.cos(a) * r,
        tap.y + Math.sin(a) * r,
        0.35,
        0.35,
        colors.snowLit,
        1 - age,
      );
    }
  }
}
