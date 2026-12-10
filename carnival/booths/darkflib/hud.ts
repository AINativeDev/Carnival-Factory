/**
 * The words and marks over the scene: the "Club Flib" board hung from the
 * roof's front, the tally of the five surprises with how many taps the hunt
 * has taken and the visit's best, the hint at the foot, the "Another round!"
 * bubble, and a ring of sparkle where each tap lands.
 */
import { canvasFont, signFont, theme } from '../../../src/northpole/theme';
import { blob, type Ctx, face, lettering, line, panel } from './brushes';
import { type Game, type Tap, TAP_FADE } from './game';
import { ROOF } from './layout';
import { type Kind, KINDS } from './surprises';

const { colors } = theme;

/** The short name each surprise has, as a visitor would call it, in the order of KINDS. */
const NAMES = ['Sparks', 'Disco', 'Cheers', 'Tumble', 'New log'] as const;

/** The short name of surprise `kind`. */
export function nameOf(kind: Kind): string {
  return NAMES[KINDS.indexOf(kind)] ?? 'Surprise';
}

/** The board fixed to the front of the roof on two short chains, with the booth's name carved in it. */
export function nameBoard(ctx: Ctx, time: number) {
  const x = ROOF.x;
  const y = ROOF.y + 6.5 + Math.sin(time / 2_100) * 0.25;
  for (const dx of [-10, 10])
    line(ctx, { x: x + dx, y: y - 3 }, { x: x + dx, y: y + 1 }, colors.ink, 0.4);
  panel(ctx, x - 15, y, 30, 7.5, colors.cocoa);
  panel(ctx, x - 14, y + 0.8, 28, 5.9, colors.wood);
  lettering(ctx, 'Club Flib', { x, y: y + 3.9 }, 0.3, signFont('slab', 18), colors.glow, 26);
}

/** What the line at the foot says: how to start, how the hunt is going, or that it's won. */
export function hint(game: Pick<Game, 'found' | 'tries' | 'done'>): string {
  const found = game.found.length;
  if (game.done !== undefined) return `All five in ${String(game.tries)} taps! Tap to hunt again`;
  if (found === 0) return 'Tap for a surprise: can you find all five?';
  return `${String(found)} of ${String(KINDS.length)} surprises found · tap again`;
}

/** The tally in the top left: a marker for each surprise, lit once found, and the visit's best. */
export function tally(ctx: Ctx, game: Game) {
  panel(ctx, 2, 2, 31, 15, colors.surface, 0.82);
  lettering(
    ctx,
    'Surprises',
    { x: 17.5, y: 5 },
    0.17,
    canvasFont('small', 'bold'),
    colors.gold,
    28,
  );
  KINDS.forEach((kind, n) => {
    const x = 6 + n * 5.8;
    const found = game.found.includes(kind);
    blob(ctx, x, 9.6, 2.2, 2.2, found ? colors.gold : colors.night, found ? 1 : 0.7);
    lettering(
      ctx,
      found ? '★' : '?',
      { x, y: 9.8 },
      0.17,
      canvasFont('small', 'bold'),
      found ? colors.ink : colors.muted,
      4,
    );
  });
  const best = game.best === undefined ? 'Find all five' : `Best: ${String(game.best)} taps`;
  lettering(ctx, best, { x: 17.5, y: 14.3 }, 0.14, canvasFont('small'), colors.muted, 28);
}

/** The line at the foot of the square. */
export function footer(ctx: Ctx, game: Game) {
  panel(ctx, 12, 92, 76, 6.5, colors.surface, 0.82);
  lettering(ctx, hint(game), { x: 50, y: 95.3 }, 0.2, canvasFont('small', 'bold'), colors.glow, 72);
}

/** The bubble that shouts "Another round!" over the bar, `shown` from 0 to 1, with the newest surprise's name. */
export function shout(ctx: Ctx, shown: number) {
  if (shown <= 0) return;
  const y = 34 + (1 - shown) * 3;
  ctx.globalAlpha = shown;
  panel(ctx, 64, y, 33, 9, colors.cream, shown);
  face(
    ctx,
    colors.cream,
    [
      { x: 82, y: y + 8.5 },
      { x: 87, y: y + 8.5 },
      { x: 86, y: y + 12.5 },
    ],
    shown,
  );
  ctx.globalAlpha = shown;
  lettering(
    ctx,
    'Another round!',
    { x: 80.5, y: y + 4.6 },
    0.26,
    signFont('rounded', 16),
    colors.berry,
    30,
  );
  ctx.globalAlpha = 1;
}

/** Over the foot, for a moment after each tap, the name of the surprise it played, and whether it's a new find. */
export function newFind(ctx: Ctx, game: Game, time: number) {
  const last = game.surprises.at(-1);
  if (!last || time - last.at > 1_400) return;
  const fresh = game.found.at(-1) === last.kind;
  ctx.globalAlpha = 1 - (time - last.at) / 1_400;
  const words = `${fresh ? 'Found: ' : ''}${nameOf(last.kind)}!`;
  lettering(ctx, words, { x: 50, y: 88.5 }, 0.24, canvasFont('small', 'bold'), colors.snowLit, 60);
  ctx.globalAlpha = 1;
}

/** A ring of sparkle spreading from where each tap landed, fading as it goes. */
export function sparkles(ctx: Ctx, taps: readonly Tap[], time: number) {
  for (const tap of taps) {
    const age = (time - tap.at) / TAP_FADE;
    if (age < 0 || age > 1) continue;
    ctx.strokeStyle = colors.glow;
    ctx.lineWidth = 0.5;
    ctx.globalAlpha = 1 - age;
    ctx.beginPath();
    ctx.arc(tap.x, tap.y, 1 + age * 5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2 + age;
      const r = 2 + age * 6;
      blob(ctx, tap.x + Math.cos(a) * r, tap.y + Math.sin(a) * r, 0.4, 0.4, colors.gold, 1 - age);
    }
  }
}
