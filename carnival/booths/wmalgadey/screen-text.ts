/**
 * The game's own words and effects on the cabinet's screen: the burst of
 * pixel sparks where the uppercut lands, the cue ring that closes on the
 * hero's fist towards the beat, the combo and best along the top, and the
 * banners: how good the last hit was, "K.O.!" and "GAME OVER".
 */
import type { Point } from '../../../src/northpole/diorama';
import { signFont, theme } from '../../../src/northpole/theme';
import { type Ctx, lettering, rect } from './brushes';
import { SCREEN } from './cabinet';
import type { Stage } from './game';

const { colors } = theme;

/** How long a hit's grade stays up after the fist connects, in ms. */
const GRADE_SHOWS = 600;

/** A burst of square pixel sparks flying out from `at`, `age` from 0 to 1 of the way through. */
export function sparks(ctx: Ctx, at: Point, age: number) {
  const tints = [colors.gold, colors.glow, colors.cream, colors.berry];
  for (let k = 0; k < 10; k++) {
    const a = (k / 10) * Math.PI * 2 + 0.3;
    const reach = 1 + age * 5 * (k % 2 ? 1 : 0.7);
    const size = 0.9 * (1 - age) + 0.2;
    const tint = tints[k % tints.length] ?? colors.gold;
    rect(
      ctx,
      at.x + Math.cos(a) * reach - size / 2,
      at.y + Math.sin(a) * reach - size / 2,
      size,
      size,
      tint,
      1 - age,
    );
  }
}

/** The ring closing on the hero's fist towards the beat: gold on its way, mint once a tap would land. */
export function cueRing(ctx: Ctx, at: Point, cue: number, onBeat: boolean) {
  ctx.strokeStyle = onBeat ? colors.mint : colors.gold;
  ctx.lineWidth = 0.5;
  ctx.globalAlpha = 0.4 + 0.6 * cue;
  ctx.beginPath();
  ctx.arc(at.x, at.y, 1.2 + (1 - cue) * 7, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 0.6;
  ctx.strokeStyle = colors.cream;
  ctx.lineWidth = 0.25;
  ctx.beginPath();
  ctx.arc(at.x, at.y, 1.2, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 1;
}

/** What the screen says along the top: the combo while playing, or "DEMO" and the visit's best. */
export function readoutText(stage: Stage): string {
  if (stage.playing) return `COMBO ${String(stage.combo)}  BEST ${String(stage.best)}`;
  return stage.best ? `DEMO  BEST ${String(stage.best)}` : 'DEMO';
}

/** The line of words under the health bars. */
export function readout(ctx: Ctx, stage: Stage) {
  const at = { x: SCREEN.x + SCREEN.w / 2, y: SCREEN.y + 4.2 };
  lettering(ctx, readoutText(stage), at, 0.09, signFont('slab', 22), colors.cream, SCREEN.w - 3);
}

/** The banner across the screen, if any: the round lost, the wrestler down, or how good a hit just was. */
export function bannerText(stage: Stage, sinceContact: number): string | undefined {
  if (stage.ended) return 'GAME OVER';
  if (stage.knockedOut) return 'K.O.!';
  if (stage.playing && stage.grade && sinceContact >= 0 && sinceContact < GRADE_SHOWS)
    return stage.grade === 'perfect' ? 'PERFECT!' : 'GOOD';
  return undefined;
}

/** Writes the banner over the fighters, with a dark drop behind its letters. */
export function banner(ctx: Ctx, stage: Stage, sinceContact: number) {
  const words = bannerText(stage, sinceContact);
  if (!words) return;
  const big = stage.ended || stage.knockedOut;
  const at = { x: SCREEN.x + SCREEN.w / 2, y: SCREEN.y + (big ? 10 : 8) };
  const font = signFont('slab', big ? 40 : 26);
  const ink = stage.ended ? colors.gold : big ? colors.berry : colors.mint;
  lettering(ctx, words, { x: at.x + 0.4, y: at.y + 0.4 }, 0.12, font, colors.ink, SCREEN.w - 2);
  lettering(ctx, words, at, 0.12, font, ink, SCREEN.w - 2);
}
