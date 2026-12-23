/**
 * The ice cave itself: faceted walls of ice round its mouth, lit from the
 * upper left, a ceiling hung with still icicles, glowing crystals that
 * breathe slowly, a snowy floor with a warm pool of light, and fairy dust
 * drifting up through it all.
 */
import { glow } from '../../../src/northpole/diorama';
import { theme } from '../../../src/northpole/theme';
import { type Ctx, disc, face, pts, sparkle } from './brushes';
import { CEILING, FLOOR } from './icicles';
import { mouth } from './opening';

const { colors } = theme;

/** The walls' facets, each a colour and its corners: the right wall faces the light, the left turns from it. */
const FACETS: readonly (readonly [string, readonly number[]])[] = [
  [colors.mountain, [0, 0, 30, 0, 26, 30, 0, 40]],
  [colors.shadow, [0, 40, 26, 30, 24, 56, 0, 66]],
  [colors.mountain, [0, 66, 24, 56, 24, 82, 0, 86]],
  [colors.slabShade, [26, 30, 30, 0, 36, 10, 30, 24]],
  [colors.shadow, [14, 50, 24, 40, 24, 62]],
  [colors.hill, [70, 0, 100, 0, 100, 36, 74, 30]],
  [colors.mountainFar, [74, 30, 100, 36, 100, 64, 76, 56]],
  [colors.hill, [76, 56, 100, 64, 100, 86, 76, 82]],
  [colors.snowShade, [70, 0, 74, 30, 66, 12]],
];

/** The still icicles along the ceiling: where each hangs and how long it is. */
const HANGING: readonly (readonly [number, number])[] = [
  [4, 7],
  [11, 4],
  [17, 9],
  [24, 5],
  [31, 6],
  [38, 3],
  [45, 5],
  [55, 4],
  [62, 6],
  [69, 3],
  [76, 8],
  [83, 5],
  [90, 9],
  [96, 4],
];

/** The faceted walls of ice round the mouth. */
function walls(ctx: Ctx) {
  ctx.fillStyle = colors.surface;
  ctx.fillRect(0, 0, 100, 100);
  for (const [colour, corners] of FACETS) face(ctx, colour, pts(...corners));
  // A rim of frost round the mouth catches the night's light.
  ctx.save();
  mouth(ctx);
  ctx.strokeStyle = colors.snowShade;
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.restore();
}

/** The ceiling's jagged edge and the still icicles hanging from it, a glint sliding slowly along them. */
function ceiling(ctx: Ctx, time: number) {
  face(ctx, colors.mountainFar, pts(0, 0, 100, 0, 100, CEILING - 2, 0, CEILING - 2));
  const glint = ((time / 60) % 140) - 20;
  for (const [x, len] of HANGING) {
    const top = CEILING - 3;
    face(ctx, colors.slab, pts(x - 2, top, x, top, x, top + len));
    face(ctx, colors.slabShade, pts(x, top, x + 2, top, x, top + len));
    const near = Math.max(0, 1 - Math.abs(glint - x) / 10);
    if (near > 0)
      face(ctx, colors.snowLit, pts(x - 1.2, top, x - 0.3, top, x - 0.2, top + len * 0.8), near);
  }
  face(ctx, colors.snowShade, pts(0, 0, 100, 0, 100, 4, 70, 6, 40, 4, 0, 6));
}

/** A cluster of three glowing crystals standing at (x, y), `s` tall, breathing slowly in `colour`. */
function crystals(ctx: Ctx, x: number, y: number, s: number, colour: string, time: number) {
  const breath = 0.6 + 0.4 * Math.sin(time / 1_600 + x);
  disc(ctx, x, y - s * 0.4, s * 0.9, colour, 0.12 * breath);
  for (const [dx, h, lean] of [
    [-0.35, 0.7, -0.25],
    [0.3, 0.6, 0.3],
    [0, 1, 0],
  ] as const) {
    const bx = x + dx * s;
    const tip = { x: bx + lean * s, y: y - h * s };
    face(
      ctx,
      colour,
      pts(bx - s * 0.16, y, tip.x - s * 0.08, tip.y + s * 0.18, tip.x, tip.y, bx, y),
    );
    face(
      ctx,
      colors.shadow,
      pts(bx, y, tip.x, tip.y, tip.x + s * 0.08, tip.y + s * 0.18, bx + s * 0.16, y),
      0.45,
    );
    face(
      ctx,
      colors.snowLit,
      pts(bx - s * 0.08, y - s * 0.1, tip.x - s * 0.03, tip.y + s * 0.2, tip.x, tip.y),
      0.5 * breath,
    );
  }
}

/** The snowy floor: warm in the light at the back left, cooler to the front right, with patches of ice. */
function floor(ctx: Ctx) {
  face(ctx, colors.snowShade, pts(0, FLOOR - 4, 100, FLOOR - 4, 100, 100, 0, 100));
  face(ctx, colors.snow, pts(0, FLOOR - 4, 100, FLOOR - 4, 100, FLOOR + 2, 0, FLOOR + 5));
  face(ctx, colors.snowLit, pts(0, FLOOR - 4, 60, FLOOR - 4, 0, FLOOR + 3), 0.8);
  face(ctx, colors.slabShade, pts(0, 97, 100, 95, 100, 100, 0, 100), 0.7);
  for (const [x, y, r] of [
    [30, 92, 6],
    [72, 94, 8],
  ] as const) {
    ctx.fillStyle = colors.ice;
    ctx.globalAlpha = 0.4;
    ctx.beginPath();
    ctx.ellipse(x, y, r, r / 4, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  glow(ctx, 50, FLOOR, 30, 0.7);
}

/** Fairy dust rising slowly through the cave, each mote to its own drift. */
export function fairyDust(ctx: Ctx, time: number) {
  const tints = [colors.glow, colors.mint, colors.violet];
  for (let n = 0; n < 16; n++) {
    const rise = (time / 45 + n * 37) % 70;
    const x = ((n * 29) % 96) + 2 + 3 * Math.sin(time / 1_500 + n);
    const y = FLOOR + 4 - rise;
    const fade = Math.min(1, rise / 10, (70 - rise) / 15);
    sparkle(ctx, x, y, 0.6 + 0.4 * ((n * 7) % 3), tints[n % 3] ?? colors.glow, 0.75 * fade);
  }
}

/** Paints the cave round the mouth: walls, ceiling, crystals and floor. */
export function cave(ctx: Ctx, time: number) {
  walls(ctx);
  ceiling(ctx, time);
  crystals(ctx, 9, 62, 9, colors.violet, time);
  crystals(ctx, 91, 70, 10, colors.mint, time);
  crystals(ctx, 14, 30, 6, colors.ice, time);
  crystals(ctx, 86, 32, 6, colors.violet, time);
  floor(ctx);
}
