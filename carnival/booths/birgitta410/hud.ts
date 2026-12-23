/**
 * The words over the scene: the chalkboard that counts the litres of punch up
 * towards 9,000 with the visit's best, the line at the foot that says what to
 * do, the end of a round, and a little ring of sparkle where each tap lands.
 */
import { canvasFont, signFont, theme } from '../../../src/northpole/theme';
import { blob, type Ctx, face, lettering, pts } from './brushes';
import type { Stage, Tap } from './game';
import { TAP_FADE } from './game';
import { GOAL, type Quality, ROUND } from './pour';

const { colors } = theme;

/** A count of litres with a comma for the thousands, as the chalkboard writes it: 9,000. */
export function litresText(litres: number): string {
  return String(Math.round(litres)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

/** The chalkboard in the top left: litres this round towards the goal, and the best of the visit. */
export function scoreboard(ctx: Ctx, stage: Stage) {
  face(ctx, colors.wood, pts(2, 2, 33, 2, 33, 21.5, 2, 21.5));
  face(ctx, colors.ink, pts(3, 3, 32, 3, 32, 20.5, 3, 20.5));
  const chalk = signFont('rounded', 14);
  lettering(ctx, 'Ladle Pour', { x: 17.5, y: 5.6 }, 0.18, chalk, colors.gold, 26);
  lettering(
    ctx,
    `${litresText(stage.litres)} L`,
    { x: 17.5, y: 10 },
    0.36,
    chalk,
    colors.cream,
    27,
  );
  const goal = `of ${litresText(GOAL)} L · best ${litresText(stage.best)}`;
  lettering(ctx, goal, { x: 17.5, y: 14.8 }, 0.15, chalk, colors.muted, 27);
  // The round's five sugarloaves, ticked off as they are poured.
  for (let n = 0; n < ROUND; n++) {
    const x = 14.5 + n * 1.5;
    const used = stage.playing && n < stage.poured;
    face(
      ctx,
      used ? colors.muted : colors.cream,
      pts(x - 0.6, 19.2, x, 17.2, x + 0.6, 19.2),
      used ? 0.4 : 0.9,
    );
  }
}

/** What the line at the foot says of the last pour while its flame burns. */
function said(quality: Quality): string {
  if (quality === 'good') return 'Soaked! A big flame';
  return quality === 'small' ? 'A little off: a small flame' : 'Splash! The rum missed';
}

/** What the line at the foot says: how to start, when to tap, how far the round is, or that it's over. */
export function hint(stage: Stage): string {
  if (!stage.playing) return 'Tap to play Ladle Pour';
  if (stage.ended) return 'Prost! Tap to pour again';
  if (stage.ready) return 'Tap when the ladle is over the sugar!';
  const last = stage.pour ? said(stage.pour.quality) : 'Sugarloaf';
  return `${last} · ${String(stage.poured)} of ${String(ROUND)}`;
}

/** The line at the foot of the square, and at the end of a round the total in the sky. */
export function footer(ctx: Ctx, stage: Stage) {
  ctx.fillStyle = colors.surface;
  ctx.globalAlpha = 0.82;
  ctx.beginPath();
  ctx.roundRect(18, 92, 64, 6.5, 3);
  ctx.fill();
  ctx.globalAlpha = 1;
  lettering(
    ctx,
    hint(stage),
    { x: 50, y: 95.3 },
    0.2,
    canvasFont('small', 'bold'),
    colors.glow,
    60,
  );
  if (!stage.ended) return;
  ctx.fillStyle = colors.cream;
  ctx.globalAlpha = 0.92;
  ctx.beginPath();
  ctx.roundRect(36, 4, 34, 11, 3);
  ctx.fill();
  ctx.globalAlpha = 1;
  lettering(ctx, 'Round over', { x: 53, y: 7 }, 0.16, canvasFont('small', 'bold'), colors.ink, 30);
  const total = `${litresText(stage.litres)} L of punch`;
  lettering(ctx, total, { x: 53, y: 11.5 }, 0.24, signFont('serif', 18), colors.berry, 31);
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
