/**
 * The theater's signs and its light: the marquee with its name in chasing
 * bulbs, the banner hung under it that points visitors to the podcast, and
 * the projector's beam from the booth high on the left wall, with dust
 * drifting through it. The bulbs chase slowly, never blink (docs/style.md).
 */
import { glow } from '../../../src/northpole/diorama';
import { theme } from '../../../src/northpole/theme';
import { blob, type Ctx, lettering, scatter } from './brushes';
import { SCREEN } from './house';

const { colors } = theme;

/** The booth's name, as the marquee spells it. */
export const MARQUEE = 'THE AIND THEATER';
/** The banner under the marquee. */
export const BANNER = 'Check out the AI Native Dev podcast on YouTube';

/** Where the projector's lens is, in the window high on the left wall. */
const LENS = { x: 8, y: 9 };

/** How bright bulb `n` is at `time`, from 0.35 to 1: a slow wave runs round the sign. */
export function bulbBrightness(n: number, time: number): number {
  return 0.675 + 0.325 * Math.sin(time / 450 - n * 0.7);
}

/** The marquee board over the screen, with its name and its ring of bulbs. */
export function marquee(ctx: Ctx, time: number): void {
  const left = 22;
  const top = 2;
  const w = 56;
  const h = 12;
  glow(ctx, 50, 8, 26, 0.5);
  ctx.fillStyle = colors.cocoa;
  ctx.fillRect(left, top, w, h);
  ctx.fillStyle = colors.gold;
  ctx.fillRect(left + 1, top + 1, w - 2, h - 2);
  ctx.fillStyle = colors.ink;
  ctx.fillRect(left + 2.5, top + 2.5, w - 5, h - 5);
  ctx.fillStyle = colors.glow;
  lettering(ctx, MARQUEE, 50, top + h / 2 + 0.3, 5.2, w - 8, 'slab');
  // The bulbs, round the board's edge.
  const across = 15;
  const down = 3;
  const bulbs: [number, number][] = [];
  for (let i = 0; i <= across; i++) bulbs.push([left + 0.6 + ((w - 1.2) * i) / across, top + 0.6]);
  for (let i = 1; i <= down; i++) bulbs.push([left + w - 0.6, top + 0.6 + ((h - 1.2) * i) / down]);
  for (let i = across - 1; i >= 0; i--)
    bulbs.push([left + 0.6 + ((w - 1.2) * i) / across, top + h - 0.6]);
  for (let i = down - 1; i >= 1; i--) bulbs.push([left + 0.6, top + 0.6 + ((h - 1.2) * i) / down]);
  bulbs.forEach(([x, y], n) => {
    const bright = bulbBrightness(n, time);
    ctx.globalAlpha = bright;
    ctx.fillStyle = colors.lantern;
    blob(ctx, x, y, 0.75);
    ctx.globalAlpha = bright * 0.25;
    blob(ctx, x, y, 1.5);
  });
  ctx.globalAlpha = 1;
}

/** The ribbon banner under the marquee, its ends notched like a pennant. */
export function banner(ctx: Ctx, time: number): void {
  const top = 15.3;
  const h = 5.4;
  const sag = Math.sin(time / 2_200) * 0.25;
  ctx.fillStyle = colors.gingerbread;
  for (const [end, tip] of [
    [15, 18.5],
    [85, 81.5],
  ] as const) {
    ctx.beginPath();
    ctx.moveTo(tip, top + 0.8);
    ctx.lineTo(end, top + 0.8);
    ctx.lineTo(end + (tip - end) * 0.45, top + h / 2 + 0.8 + sag);
    ctx.lineTo(end, top + h + 0.8);
    ctx.lineTo(tip, top + h + 0.8);
    ctx.fill();
  }
  ctx.fillStyle = colors.cream;
  ctx.beginPath();
  ctx.moveTo(18.5, top);
  ctx.quadraticCurveTo(50, top + 1 + sag, 81.5, top);
  ctx.lineTo(81.5, top + h);
  ctx.quadraticCurveTo(50, top + h + 1 + sag, 18.5, top + h);
  ctx.fill();
  ctx.fillStyle = colors.berry;
  lettering(ctx, BANNER, 50, top + h / 2 + 0.5 + sag / 2, 3.1, 58);
}

/** The projector's window high on the left wall, and the soft beam from it to the screen. */
export function beam(ctx: Ctx, time: number): void {
  const { x, y, w, h } = SCREEN;
  ctx.fillStyle = colors.cocoa;
  ctx.fillRect(LENS.x - 5, LENS.y - 4, 10, 8);
  ctx.fillStyle = colors.lantern;
  ctx.fillRect(LENS.x - 3.8, LENS.y - 2.8, 7.6, 5.6);
  ctx.fillStyle = colors.ink;
  blob(ctx, LENS.x + 0.5, LENS.y, 1.8);
  ctx.fillStyle = colors.glow;
  blob(ctx, LENS.x + 0.5, LENS.y, 1);
  // The beam: two soft layers that breathe a little with the film.
  const shimmer = 0.08 + 0.012 * Math.sin(time / 700);
  ctx.fillStyle = colors.glow;
  for (const spread of [0, 2.5]) {
    ctx.globalAlpha = shimmer;
    ctx.beginPath();
    ctx.moveTo(LENS.x + 0.5, LENS.y - 0.8);
    ctx.lineTo(x + w + spread, y - spread);
    ctx.lineTo(x + w + spread, y + h + spread);
    ctx.lineTo(x - spread, y + h + spread);
    ctx.lineTo(LENS.x - 0.3, LENS.y + 0.8);
    ctx.fill();
  }
  // Dust motes drifting slowly through the light.
  ctx.fillStyle = colors.snowLit;
  for (let n = 0; n < 14; n++) {
    const along = (scatter(n) + time / (14_000 + n * 900)) % 1;
    const across = scatter(n + 40);
    const px = LENS.x + (x + w * across - LENS.x) * along;
    const py = LENS.y + (y + h * (1 - across) - LENS.y) * along + Math.sin(time / 1_300 + n) * 0.8;
    ctx.globalAlpha = 0.35 + 0.3 * Math.sin(time / 900 + n * 2);
    blob(ctx, px, py, 0.35);
  }
  ctx.globalAlpha = 1;
}
