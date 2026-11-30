/**
 * What the silver screen shows: the reel on show, drawn inside the screen's
 * rectangle. The reels are looping animations from `time`, standing in for the
 * podcast, since a booth can play neither video nor sound.
 */
import type { SquarePointer } from '../../../src/northpole/square';
import { signFont, theme } from '../../../src/northpole/theme';
import { drawHost, drawMicrophone, HOSTS } from './hosts';
import { flicker, type Reel, waveLevel } from './reels';

const { colors } = theme;

/** The screen's rectangle in the square's 0 to 100 units. */
export const SCREEN = { x: 24, y: 17, w: 52, h: 30 };

/**
 * The taps this frame that land on the screen, so only a tap on the screen
 * swaps the reel: the pointer comes in `size` units, the screen in 0 to 100.
 */
export function tapsOnScreen(pointer: SquarePointer | undefined, size: number): number {
  if (!pointer) return 0;
  const x = (pointer.x * 100) / size;
  const y = (pointer.y * 100) / size;
  const inside =
    x >= SCREEN.x && x <= SCREEN.x + SCREEN.w && y >= SCREEN.y && y <= SCREEN.y + SCREEN.h;
  return inside ? pointer.presses : 0;
}

/** Fills the screen with a dusky backdrop in the colours of the reel's mood. */
function backdropOf(ctx: CanvasRenderingContext2D, from: string, to: string) {
  const fill = ctx.createLinearGradient(0, SCREEN.y, 0, SCREEN.y + SCREEN.h);
  fill.addColorStop(0, from);
  fill.addColorStop(1, to);
  ctx.fillStyle = fill;
  ctx.fillRect(SCREEN.x, SCREEN.y, SCREEN.w, SCREEN.h);
}

/** Two hosts at a table, talking, with sound waves rising from their microphones. */
function drawStudio(ctx: CanvasRenderingContext2D, time: number) {
  backdropOf(ctx, colors.dusk, colors.duskLow);
  const s = SCREEN.h * 0.85;
  const top = SCREEN.y + SCREEN.h * 0.22;
  const centre = SCREEN.x + SCREEN.w / 2;
  drawHost(ctx, HOSTS[0], centre - SCREEN.w * 0.2, top, s, time);
  drawHost(ctx, HOSTS[1], centre + SCREEN.w * 0.2, top, s, time + 900);
  ctx.fillStyle = colors.wood;
  ctx.fillRect(SCREEN.x, SCREEN.y + SCREEN.h * 0.78, SCREEN.w, SCREEN.h * 0.22);
  drawMicrophone(ctx, centre - SCREEN.w * 0.08, SCREEN.y + SCREEN.h * 0.68, s, time);
  drawMicrophone(ctx, centre + SCREEN.w * 0.08, SCREEN.y + SCREEN.h * 0.68, s, time + 500);
}

/** A row of bars that rise and fall like a voice, with the lantern's warm light on them. */
function drawWaveform(ctx: CanvasRenderingContext2D, time: number) {
  backdropOf(ctx, colors.night, colors.surface);
  const bars = 16;
  const gap = SCREEN.w / (bars + 1);
  for (let n = 0; n < bars; n++) {
    const h = SCREEN.h * (0.12 + 0.6 * waveLevel(time, n));
    ctx.fillStyle = n % 3 === 0 ? colors.aurora : colors.lantern;
    ctx.fillRect(SCREEN.x + gap * (n + 0.6), SCREEN.y + SCREEN.h / 2 - h / 2, gap * 0.6, h);
  }
}

/** The title card: the show's name, with a few stars twinkling slowly behind it. */
function drawTitle(ctx: CanvasRenderingContext2D, time: number) {
  backdropOf(ctx, colors.night, colors.dusk);
  for (let n = 0; n < 14; n++) {
    ctx.globalAlpha = 0.4 + 0.4 * Math.sin(time / 800 + n * 2.3);
    ctx.fillStyle = colors.glow;
    ctx.fillRect(SCREEN.x + ((n * 37) % 50) + 1, SCREEN.y + ((n * 17) % 28) + 1, 1, 1);
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = colors.snowLit;
  ctx.textAlign = 'center';
  ctx.font = signFont('serif', 7);
  ctx.fillText('AI Native Dev', SCREEN.x + SCREEN.w / 2, SCREEN.y + SCREEN.h * 0.5);
  ctx.fillStyle = colors.gold;
  ctx.font = signFont('serif', 3.6, false, true);
  ctx.fillText('now showing, on a loop', SCREEN.x + SCREEN.w / 2, SCREEN.y + SCREEN.h * 0.72);
}

/** Paints the reel on the screen, clipped to it, under a soft flicker. */
export function drawReel(ctx: CanvasRenderingContext2D, reel: Reel, time: number) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(SCREEN.x, SCREEN.y, SCREEN.w, SCREEN.h);
  ctx.clip();
  ctx.globalAlpha = flicker(time);
  if (reel === 'studio') drawStudio(ctx, time);
  else if (reel === 'waveform') drawWaveform(ctx, time);
  else drawTitle(ctx, time);
  ctx.restore();
}
