/**
 * The silver screen: the latest episode as an old black-and-white reel, its
 * two hosts in a little studio, with film grain, a wandering scratch and a
 * soft vignette, and the title cards a round opens and closes with. Only the
 * theme's greys and whites draw on it, so it reads as old film.
 */
import { theme } from '../../../src/northpole/theme';
import { blob, type Ctx, lettering, panel, scatter } from './brushes';
import type { Game } from './game';
import { hosts } from './hosts';
import { SCREEN } from './house';

const { colors } = theme;

/** How long the "Now showing" card stays up at the start of a round, in seconds. */
export const NOW_SHOWING = 1.8;

/** Which card is on the screen over the reel, if any. */
export function cardFor(game: Game, seconds: number): 'now-showing' | 'the-end' | undefined {
  if (game.phase === 'ended') return 'the-end';
  if (game.phase === 'playing' && seconds < NOW_SHOWING) return 'now-showing';
  return undefined;
}

/** The studio behind the hosts: a back wall, an "On air" light and the show's name. */
function studio(ctx: Ctx, time: number): void {
  const { x, y, w, h } = SCREEN;
  ctx.fillStyle = colors.slab;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = colors.snowShade;
  ctx.globalAlpha = 0.5;
  ctx.fillRect(x, y, w * 0.45, h);
  ctx.globalAlpha = 1;
  // Acoustic panels on the back wall.
  ctx.fillStyle = colors.slabShade;
  for (let n = 0; n < 4; n++) ctx.fillRect(x + 4 + n * 13.5, y + 8, 10, 8);
  ctx.fillStyle = colors.ink;
  lettering(ctx, 'AI NATIVE DEV', x + w / 2 - 3, y + 4, 3.4, 26, 'condensed');
  // The "On air" light, glowing softly.
  ctx.fillStyle = colors.ink;
  panel(ctx, x + w - 13, y + 1.6, 11, 3.4, 0.8);
  ctx.globalAlpha = 0.75 + 0.2 * Math.sin(time / 1_100);
  ctx.fillStyle = colors.snow;
  lettering(ctx, 'ON AIR', x + w - 7.5, y + 3.4, 2.2, 9);
  ctx.globalAlpha = 1;
}

/** Old film's wear: specks of grain that change eight times a second, a scratch and the vignette. */
function wear(ctx: Ctx, time: number): void {
  const { x, y, w, h } = SCREEN;
  const frame = Math.floor(time / 125);
  ctx.fillStyle = colors.ink;
  for (let n = 0; n < 9; n++) {
    ctx.globalAlpha = 0.35;
    blob(ctx, x + w * scatter(frame * 9 + n), y + h * scatter(frame * 9 + n + 0.5), 0.25);
  }
  ctx.globalAlpha = 0.2;
  ctx.fillRect(x + w * (0.2 + 0.6 * scatter(Math.floor(time / 900))), y, 0.25, h);
  // The vignette: the corners darker, as an old projector's lamp lights them.
  ctx.fillStyle = colors.shadow;
  for (const inset of [0, 1.5, 3]) {
    ctx.globalAlpha = 0.12;
    ctx.fillRect(x, y, w, 2.5 - inset / 2);
    ctx.fillRect(x, y + h - 2.5 + inset / 2, w, 2.5 - inset / 2);
    ctx.fillRect(x, y, 3 - inset / 2, h);
    ctx.fillRect(x + w - 3 + inset / 2, y, 3 - inset / 2, h);
  }
  // A gentle flicker over the whole picture, far too slow and faint to flash.
  ctx.globalAlpha = 0.04 + 0.025 * Math.sin(time / 230) * Math.sin(time / 610);
  ctx.fillRect(x, y, w, h);
  ctx.globalAlpha = 1;
}

/** A title card over the reel, in the style of a silent film's intertitle. */
function card(ctx: Ctx, title: string, line: string): void {
  const { x, y, w, h } = SCREEN;
  ctx.fillStyle = colors.ink;
  ctx.globalAlpha = 0.92;
  ctx.fillRect(x, y, w, h);
  ctx.globalAlpha = 1;
  ctx.strokeStyle = colors.snowShade;
  ctx.lineWidth = 0.5;
  ctx.strokeRect(x + 3, y + 3, w - 6, h - 6);
  ctx.fillStyle = colors.snow;
  lettering(ctx, title, x + w / 2, y + h / 2 - 3, 6.5, w - 12, 'serif');
  ctx.fillStyle = colors.snowShade;
  lettering(ctx, line, x + w / 2, y + h / 2 + 5, 3, w - 12, 'serif');
}

/** The screen at `time`: the reel of the episode, its wear, and any card over it. */
export function film(ctx: Ctx, game: Game, time: number, seconds: number, level: number): void {
  const { x, y, w, h } = SCREEN;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  studio(ctx, time);
  hosts(ctx, x + w / 2, y + h - 2.5, seconds, level);
  const showing = cardFor(game, seconds);
  if (showing === 'now-showing') card(ctx, 'Now showing', 'The latest episode');
  if (showing === 'the-end') {
    const score = Math.floor(game.score);
    card(
      ctx,
      game.walkedOut ? 'Intermission!' : 'The End',
      game.walkedOut
        ? `The audience walked out. Score ${String(score)}`
        : `Score ${String(score)}. Best ${String(Math.floor(game.best))}`,
    );
  }
  wear(ctx, time);
  ctx.restore();
}
