/**
 * What the gallery tells the visitor: the sights where they aim, each cork's
 * flight and its pop of confetti (or puff of snow), the scores painted on the
 * counter, a one-line hint, and the result card with the prize once time's up.
 */
import { theme } from '../../../src/northpole/theme';
import { blob, type Ctx, lettering, panel, scatter } from './brushes';
import { CREDITS, type Game, POP, prizeFor, ROUND } from './game';

const { colors } = theme;

/** How long a cork takes to fly from the muzzle to where it lands, in ms. */
const FLIGHT = 120;
const CONFETTI = [colors.gold, colors.berry, colors.mint, colors.violet];

/** Where the sights drift at rest, when nobody is aiming: slow loops across the targets. */
export function restingAim(time: number): { x: number; y: number } {
  return { x: 50 + 28 * Math.sin(time / 1700), y: 46 + 14 * Math.sin(time / 1100) };
}

/** The line under the counter: what to do, or how the round is going. */
export function hintFor(game: Game, time: number): string {
  if (game.phase === 'idle') return 'Tap the targets to play!';
  if (game.phase === 'ended')
    return time - game.endedAt < CREDITS ? "Time's up!" : 'Tap to play again';
  if (game.combo >= 6) return `${String(game.combo)} in a row! Triple points!`;
  if (game.combo >= 3) return `${String(game.combo)} in a row! Double points!`;
  return 'Pop the tin targets!';
}

/** The seconds left in a round, as the counter shows them. */
export function secondsLeft(game: Game, time: number): number {
  if (game.phase === 'ended') return 0;
  if (game.phase === 'idle') return ROUND / 1000;
  return Math.max(0, Math.ceil((ROUND - (time - game.start)) / 1000));
}

/** The sights: a berry ring with its cross, turning gold when they're on a target. */
export function sights(ctx: Ctx, aim: { x: number; y: number }, locked: boolean, time: number) {
  const r = 3.4 + (locked ? Math.sin(time / 120) * 0.3 : 0);
  ctx.strokeStyle = locked ? colors.gold : colors.berry;
  ctx.lineWidth = 0.6;
  ctx.beginPath();
  ctx.arc(aim.x, aim.y, r, 0, Math.PI * 2);
  for (const [dx, dy] of [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ] as const) {
    ctx.moveTo(aim.x + dx * (r - 1.2), aim.y + dy * (r - 1.2));
    ctx.lineTo(aim.x + dx * (r + 1.6), aim.y + dy * (r + 1.6));
  }
  ctx.stroke();
}

/** Each cork in flight from `from`, then its burst: confetti and points for a hit, snow for a miss. */
export function pops(ctx: Ctx, game: Game, from: { x: number; y: number }, time: number) {
  for (const [n, pop] of game.pops.entries()) {
    const age = time - pop.at;
    if (age < FLIGHT) {
      const t = age / FLIGHT;
      ctx.fillStyle = colors.cream;
      blob(ctx, from.x + (pop.x - from.x) * t, from.y + (pop.y - from.y) * t, 1 - t * 0.4);
      continue;
    }
    const t = (age - FLIGHT) / (POP - FLIGHT);
    ctx.globalAlpha = 1 - t;
    if (pop.points === 0) {
      ctx.fillStyle = colors.snow;
      for (let k = 0; k < 5; k++) {
        const a = scatter(n * 7 + k) * Math.PI * 2;
        blob(ctx, pop.x + Math.cos(a) * t * 3, pop.y + Math.sin(a) * t * 3, 0.9 + t);
      }
    } else {
      for (let k = 0; k < 12; k++) {
        const a = (k / 12) * Math.PI * 2 + scatter(n + k);
        const reach = t * (6 + 3 * scatter(k * 3 + n));
        ctx.fillStyle = CONFETTI[k % CONFETTI.length] ?? colors.gold;
        ctx.fillRect(
          pop.x + Math.cos(a) * reach,
          pop.y + Math.sin(a) * reach + t * t * 5,
          0.9,
          0.9,
        );
      }
      ctx.fillStyle = colors.glow;
      const label =
        pop.times > 1 ? `+${String(pop.points)} x${String(pop.times)}` : `+${String(pop.points)}`;
      lettering(ctx, label, pop.x, pop.y - 6 - t * 6, 4, 24, 'rounded');
    }
    ctx.globalAlpha = 1;
  }
}

/** The scores painted on the counter's front, and the hint under it. */
export function scoreboard(ctx: Ctx, game: Game, time: number): void {
  ctx.fillStyle = colors.cream;
  lettering(ctx, `SCORE ${String(game.score)}`, 33, 82, 4, 20, 'slab');
  lettering(ctx, `BEST ${String(game.best)}`, 70, 82, 4, 20, 'slab');
  ctx.fillStyle = colors.ink;
  ctx.globalAlpha = 0.55;
  panel(ctx, 22, 91, 56, 6, 3);
  ctx.globalAlpha = 1;
  ctx.fillStyle = colors.text;
  lettering(ctx, hintFor(game, time), 50, 94.2, 3.6, 52);
  const left = secondsLeft(game, time);
  ctx.fillStyle = left <= 5 && game.phase === 'playing' ? colors.berry : colors.gold;
  panel(ctx, 44, 74.5, 12, 4.4, 2.2);
  ctx.fillStyle = colors.ink;
  lettering(ctx, `0:${String(left).padStart(2, '0')}`, 50, 76.9, 3.4, 11);
}

/** Once time's up, the card over the gallery: the score, the hits, and the prize it wins. */
export function resultCard(ctx: Ctx, game: Game): void {
  if (game.phase !== 'ended') return;
  ctx.fillStyle = colors.night;
  ctx.globalAlpha = 0.85;
  panel(ctx, 20, 26, 60, 38, 4);
  ctx.globalAlpha = 1;
  ctx.fillStyle = colors.gold;
  panel(ctx, 20, 26, 60, 1.2, 0.6);
  lettering(ctx, "TIME'S UP!", 50, 33, 6, 54, 'slab');
  ctx.fillStyle = colors.text;
  lettering(ctx, `${String(game.score)} points`, 50, 41, 5, 54, 'rounded');
  ctx.fillStyle = colors.muted;
  lettering(ctx, `${String(game.hits)} hits from ${String(game.shots)} corks`, 50, 47.5, 3.4, 54);
  const prize = prizeFor(game.score);
  ctx.fillStyle = prize ? colors.mint : colors.muted;
  lettering(ctx, prize ? `You win ${prize.name}!` : 'No prize this time', 50, 55, 4, 56, 'rounded');
  ctx.fillStyle = colors.muted;
  lettering(ctx, `Best this visit: ${String(game.best)}`, 50, 60.5, 3, 54);
}
