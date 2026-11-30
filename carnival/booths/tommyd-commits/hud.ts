/**
 * What the projectionist reads and touches: the volume meter on the right
 * wall with its "just right" band, the quieter and louder buttons in the
 * bottom corners, the score and the visit's best on the left wall, the hint
 * along the stage, the usher's torch that follows the pointer, and the popcorn
 * that bursts where each tap lands. Its text is the booth's own, drawn with
 * `fillText`.
 */
import { glow } from '../../../src/northpole/diorama';
import { theme } from '../../../src/northpole/theme';
import { blob, type Ctx, lettering, panel, scatter } from './brushes';
import { BAND, BURST, type Feeling, type Game, ROUND } from './game';

const { colors } = theme;

/** The meter's place on the right wall. */
const METER = { x: 88, y: 24, w: 7, h: 30 };

/** What the stage's hint says, for the phase of the game and how it sounds now. */
export function hintFor(game: Game, feeling: Feeling, seconds: number): string {
  if (game.phase === 'demo') return 'Tap to play: keep the volume just right';
  if (game.phase === 'ended') return 'Tap to play again';
  const left = Math.max(0, Math.ceil(ROUND / 1000 - seconds));
  const call =
    feeling === 'quiet'
      ? 'Too quiet! Turn it up'
      : feeling === 'loud'
        ? 'Too loud! Turn it down'
        : 'Just right!';
  return `${call}  ${String(left)}s`;
}

/** The volume meter: the level the audience hears, against the band where it's just right. */
function meter(ctx: Ctx, level: number, feeling: Feeling): void {
  const { x, y, w, h } = METER;
  ctx.fillStyle = colors.cocoa;
  panel(ctx, x - 1.5, y - 5, w + 3, h + 7.5, 1.5);
  ctx.fillStyle = colors.ink;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = colors.mint;
  ctx.globalAlpha = 0.35;
  ctx.fillRect(x, y + h * (0.5 - BAND), w, h * BAND * 2);
  ctx.globalAlpha = 1;
  const fill = feeling === 'right' ? colors.mint : feeling === 'loud' ? colors.berry : colors.ice;
  ctx.fillStyle = fill;
  ctx.fillRect(x + 1.2, y + h * (1 - level), w - 2.4, h * level);
  ctx.fillStyle = colors.glow;
  ctx.fillRect(x - 0.8, y + h * (1 - level) - 0.4, w + 1.6, 0.8);
  ctx.fillStyle = colors.cream;
  lettering(ctx, 'VOL', x + w / 2, y - 2.4, 2.6, w + 2);
}

/** A round button in a bottom corner: `glowing` while the pointer is on its half. */
function button(ctx: Ctx, x: number, mark: string, word: string, glowing: boolean): void {
  if (glowing) glow(ctx, x, 91, 9, 0.9);
  ctx.fillStyle = colors.shadow;
  blob(ctx, x + 0.6, 92.4, 6, 5.2);
  ctx.fillStyle = glowing ? colors.gold : colors.gingerbread;
  blob(ctx, x, 91, 5.6, 5);
  ctx.fillStyle = colors.glow;
  ctx.globalAlpha = 0.6;
  blob(ctx, x - 1.6, 89.2, 2.2, 1.2);
  ctx.globalAlpha = 1;
  ctx.fillStyle = colors.ink;
  lettering(ctx, mark, x, 90.2, 6, 8);
  lettering(ctx, word, x, 94.2, 2.3, 9);
}

/** The score and the visit's best, on a little board on the left wall. */
function scoreboard(ctx: Ctx, game: Game): void {
  ctx.fillStyle = colors.surface;
  ctx.globalAlpha = 0.9;
  panel(ctx, 2, 22, 13, 13, 1.5);
  ctx.globalAlpha = 1;
  ctx.fillStyle = colors.glow;
  lettering(ctx, `♪ ${String(Math.floor(game.score))}`, 8.5, 26.5, 4, 11);
  ctx.fillStyle = colors.snow;
  lettering(ctx, `best ${String(Math.floor(game.best))}`, 8.5, 31.5, 2.6, 11);
}

/** Popcorn flying out where each remembered tap landed, falling as it fades. */
function popcorn(ctx: Ctx, game: Game, time: number): void {
  for (const burst of game.taps) {
    const age = (time - burst.time) / 1000;
    const fade = 1 - (time - burst.time) / BURST;
    if (fade <= 0) continue;
    for (let k = 0; k < 9; k++) {
      const angle = Math.PI * (1.05 + 0.9 * (k / 8)) + scatter(burst.time + k) * 0.3;
      const speed = 22 + scatter(k + burst.time * 0.5) * 18;
      const px = burst.x + Math.cos(angle) * speed * age;
      const py = burst.y + Math.sin(angle) * speed * age + 40 * age * age;
      ctx.globalAlpha = fade;
      ctx.fillStyle = colors.cream;
      blob(ctx, px, py, 1.1);
      ctx.fillStyle = colors.gold;
      blob(ctx, px + 0.4, py + 0.4, 0.5);
    }
  }
  ctx.globalAlpha = 1;
}

/** Everything the projectionist reads and touches, with `lookAt` the pointer in 0 to 100 units. */
export function hud(
  ctx: Ctx,
  game: Game,
  level: number,
  feeling: Feeling,
  seconds: number,
  lookAt: { x: number; y: number } | undefined,
  time: number,
): void {
  if (lookAt) {
    // The usher's torch, following the pointer round the house.
    glow(ctx, lookAt.x, lookAt.y, 8, 1);
    ctx.fillStyle = colors.glow;
    ctx.globalAlpha = 0.5;
    blob(ctx, lookAt.x, lookAt.y, 1.4);
    ctx.globalAlpha = 1;
  }
  meter(ctx, level, feeling);
  scoreboard(ctx, game);
  const playing = game.phase === 'playing';
  button(ctx, 8, '−', 'quieter', playing && lookAt !== undefined && lookAt.x < 50);
  button(ctx, 92, '+', 'louder', playing && lookAt !== undefined && lookAt.x >= 50);
  // The hint, along the front of the stage.
  ctx.fillStyle = colors.ink;
  ctx.globalAlpha = 0.6;
  panel(ctx, 20, 62.2, 60, 4.4, 1.2);
  ctx.globalAlpha = game.phase === 'playing' ? 1 : 0.8 + 0.2 * Math.sin(time / 500);
  ctx.fillStyle = feeling === 'right' || !playing ? colors.glow : colors.snow;
  lettering(ctx, hintFor(game, feeling, seconds), 50, 64.5, 3, 57);
  ctx.globalAlpha = 1;
  popcorn(ctx, game, time);
}
