/**
 * The All Things AI logo built out of snow and timber: a timber launch pad on
 * the snow, a big ice-blue A standing over it as the launch gantry, and a tall
 * ice-blue tower beside it as the I, with five countdown lanterns down its
 * front and a string of lights between the two.
 */
import { box, glow, type Point, shadow, stringLights } from '../../../src/northpole/diorama';
import { theme } from '../../../src/northpole/theme';
import { type Ctx, disc, face, line, pts } from './brushes';

const { colors } = theme;

/** Which way the letters' thickness runs: back and to the right, away from the light. */
const DEPTH = { x: 2.4, y: -1.6 };

/** The A's outline, round its outside and back in round the space the rocket stands in. */
export const LETTER_A = pts(24, 66, 39.5, 26, 48.5, 26, 64, 66, 55, 66, 44, 37, 33, 66);
/** The I's outline. */
export const LETTER_I = pts(68, 26, 76, 26, 76, 66, 68, 66);
/** Where each countdown lantern hangs on the I, from the top one down. */
export const LANTERN_SPOTS: readonly Point[] = [31, 38, 45, 52, 59].map((y) => ({ x: 72, y }));

/** The timber pad: planks on a low slab of packed snow, under both letters. */
export function pad(ctx: Ctx) {
  shadow(ctx, 52, 70, 50);
  box(ctx, -15, -6, 34, 15, 1.5, colors.snowLit, colors.snow, colors.snowShade);
  box(ctx, -13, -4, 30, 11, 1.2, colors.slab, colors.wood, colors.cocoa, 1.5);
  ctx.strokeStyle = colors.slabShade;
  ctx.globalAlpha = 0.35;
  ctx.lineWidth = 0.25;
  for (let k = 1; k < 10; k++) {
    const gx = -13 + k * 3;
    ctx.beginPath();
    ctx.moveTo(50 + gx + 4, 66 + (gx - 4) / 2 - 2.7);
    ctx.lineTo(50 + gx - 7, 66 + (gx + 7) / 2 - 2.7);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

/** A letter as a thick slab of ice: its back and edges shaded, its front lit, snow on its tops. */
function slab(ctx: Ctx, outline: readonly Point[]) {
  for (let k = 4; k >= 1; k--)
    face(
      ctx,
      k > 2 ? colors.shadow : colors.mountain,
      outline.map((p) => ({ x: p.x + (DEPTH.x * k) / 4, y: p.y + (DEPTH.y * k) / 4 })),
    );
  face(ctx, colors.ice, outline);
}

/** The timber braces across the gantry's legs, and its lit left edge. */
function bracing(ctx: Ctx) {
  for (const y of [36, 46, 56]) {
    const left = 24 + ((66 - y) / 40) * 15.5;
    const right = 64 - ((66 - y) / 40) * 15.5;
    const innerLeft = 33 + ((66 - y) / 29) * 11;
    const innerRight = 55 - ((66 - y) / 29) * 11;
    const inside = y > 37;
    line(
      ctx,
      { x: left + 0.8, y },
      { x: inside ? innerLeft - 0.6 : right - 0.8, y },
      colors.wood,
      0.9,
    );
    if (inside) line(ctx, { x: innerRight + 0.6, y }, { x: right - 0.8, y }, colors.wood, 0.9);
  }
  line(ctx, { x: 25, y: 64.5 }, { x: 39.6, y: 27 }, colors.snowLit, 0.9, 0.7);
  line(ctx, { x: 68.6, y: 27 }, { x: 68.6, y: 65 }, colors.snowLit, 0.9, 0.7);
}

/** Snow lying along the letters' tops, lit from the upper left. */
function snowCaps(ctx: Ctx) {
  face(ctx, colors.snow, pts(39, 26.4, 39.6, 24.6, 42, 23.8, 49, 24, 51, 24.8, 48.6, 26.4));
  face(ctx, colors.snow, pts(67.6, 26.4, 68.4, 24.4, 71, 23.6, 77.5, 23.8, 78.4, 24.6, 76.2, 26.4));
  face(ctx, colors.snowShade, pts(48.6, 26.4, 51, 24.8, 50.9, 25.6, 49.2, 27.4));
}

/** The countdown lanterns on the I, each as lit as `lit` says, glowing softly as it comes on. */
function lanterns(ctx: Ctx, lit: readonly number[], time: number) {
  LANTERN_SPOTS.forEach((spot, n) => {
    const on = lit[n] ?? 0;
    const shimmer = 0.9 + 0.1 * Math.sin(time / 500 + n);
    disc(ctx, spot.x, spot.y, 2.3, colors.night, 0.75);
    disc(ctx, spot.x, spot.y, 1.6, colors.cocoa);
    if (on <= 0) return;
    glow(ctx, spot.x, spot.y, 5, on * shimmer);
    disc(ctx, spot.x, spot.y, 1.6, colors.lantern, on);
    disc(ctx, spot.x - 0.4, spot.y - 0.4, 0.6, colors.glow, on);
  });
}

/** The shaded space inside the A, where the rocket stands out against the dark. */
const INSIDE_A = pts(33, 66, 44, 37, 55, 66);

/** The big A, standing over the pad as the gantry, its inside in shadow so the rocket stands out. */
export function gantry(ctx: Ctx) {
  face(ctx, colors.shadow, INSIDE_A);
  face(ctx, colors.dusk, pts(36, 66, 44, 43, 52, 66), 0.6);
  glow(ctx, 44, 64, 9);
  slab(ctx, LETTER_A);
  bracing(ctx);
}

/** The I tower with its countdown lanterns, the snow on both letters and the lights strung between them. */
export function tower(ctx: Ctx, lit: readonly number[], time: number) {
  slab(ctx, LETTER_I);
  snowCaps(ctx);
  lanterns(ctx, lit, time);
  const sag = (n: number, from: Point, to: Point, dip: number) =>
    Array.from({ length: n + 1 }, (_, k) => {
      const u = k / n;
      return {
        x: from.x + (to.x - from.x) * u,
        y: from.y + (to.y - from.y) * u + Math.sin(u * Math.PI) * dip,
      };
    });
  const bulbs = [colors.gold, colors.berry, colors.mint, colors.lantern];
  stringLights(ctx, sag(7, { x: 49.5, y: 27 }, { x: 68, y: 27.5 }, 4), bulbs, time);
  stringLights(ctx, sag(6, { x: 39, y: 27 }, { x: 17, y: 49 }, 3), bulbs, time + 900);
}
