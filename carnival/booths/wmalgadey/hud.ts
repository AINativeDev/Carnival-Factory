/**
 * The words and touches over the whole scene: the line at the foot that says
 * what to do, a neon glow that follows the pointer, and a burst of pixel
 * sparks where each tap lands.
 */
import { canvasFont, theme } from '../../../src/northpole/theme';
import { blob, type Ctx, lettering, rect } from './brushes';
import type { Point } from '../../../src/northpole/diorama';
import { type Stage, type Tap, TAP_FADE } from './game';

const { colors } = theme;

/** What the line at the foot says: how to start, what to tap for, or how the round ended. */
export function hint(stage: Stage): string {
  if (!stage.playing) return 'Tap to play Frost Fighters';
  if (stage.ended) return `Combo ${String(stage.combo)}! Tap to play again`;
  if (stage.combo === 0) return 'Tap as the ring closes on the fist!';
  return `Combo ${String(stage.combo)}: keep tapping on the beat`;
}

/** The line at the foot of the square. */
export function footer(ctx: Ctx, stage: Stage) {
  ctx.fillStyle = colors.surface;
  ctx.globalAlpha = 0.85;
  ctx.beginPath();
  ctx.roundRect(18, 92.2, 64, 6.5, 3);
  ctx.fill();
  ctx.globalAlpha = 1;
  const at = { x: 50, y: 95.5 };
  lettering(ctx, hint(stage), at, 0.2, canvasFont('small', 'bold'), colors.glow, 60);
}

/** A soft violet pool of neon under the pointer, so the room answers it. */
export function pointerGlow(ctx: Ctx, look: Point | undefined) {
  if (!look) return;
  blob(ctx, look.x, look.y, 7, 7, colors.violet, 0.12);
  blob(ctx, look.x, look.y, 3, 3, colors.violet, 0.14);
}

/** A burst of square pixel sparks spreading from where each tap landed, fading as it goes. */
export function tapBursts(ctx: Ctx, taps: readonly Tap[], time: number) {
  const tints = [colors.mint, colors.violet, colors.gold];
  for (const tap of taps) {
    const age = (time - tap.at) / TAP_FADE;
    if (age < 0 || age > 1) continue;
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      const r = 1.5 + age * 6;
      const size = 1.2 * (1 - age) + 0.3;
      const tint = tints[k % tints.length] ?? colors.mint;
      rect(
        ctx,
        tap.x + Math.cos(a) * r - size / 2,
        tap.y + Math.sin(a) * r - size / 2,
        size,
        size,
        tint,
        1 - age,
      );
    }
  }
}
