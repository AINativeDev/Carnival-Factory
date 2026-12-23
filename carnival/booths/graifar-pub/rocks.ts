/**
 * The ice rocks the elf hides behind: faceted boulders of blue ice with snow
 * on top, lit from the upper left. Each icicle that lands on one cracks it a
 * little more; the third shatters it to a heap of shards that slowly grows
 * back into a rock.
 */
import { shadow } from '../../../src/northpole/diorama';
import { theme } from '../../../src/northpole/theme';
import { type Ctx, face, pts } from './brushes';
import { ROCK_BASE, ROCKS } from './icicles';
import { REGROW, type Rock, ROCK_HITS, standing } from './round';

const { colors } = theme;

/** The cracks an ice rock shows after each hit, as lines across its face from its top. */
const CRACKS: readonly (readonly number[])[] = [
  [-0.1, 0, 0.05, 0.45, -0.05, 0.8],
  [0.25, 0.1, 0.15, 0.5, 0.3, 0.9],
  [-0.3, 0.2, -0.2, 0.6],
];

/** The boulder's faces, each a colour and its corners as fractions: across from its middle, and up from its base. */
const FACES: readonly (readonly [string, readonly number[]])[] = [
  [colors.ice, [-1, 0, -0.8, 0.6, -0.3, 1, 0.1, 0.95, 0, 0]],
  [colors.slabShade, [0, 0, 0.1, 0.95, 0.6, 0.8, 1, 0.3, 1, 0]],
  [colors.slab, [-0.8, 0.6, -0.55, 0.3, -0.3, 1]],
  [colors.snow, [-0.55, 0.85, -0.3, 1, 0.1, 0.95, 0.6, 0.8, 0.3, 0.72, -0.2, 0.78]],
];

/** The glint that slides slowly over the boulder's lit face, in the same fractions. */
const GLINT = [-0.6, 0.2, -0.4, 0.65, -0.25, 0.6, -0.45, 0.15];

/** Corners given as fractions of a boulder at `x`, `half` wide each way and `h` tall, on the drawing. */
function corners(x: number, half: number, h: number, fractions: readonly number[]) {
  const out: number[] = [];
  for (let n = 0; n + 1 < fractions.length; n += 2)
    out.push(x + (fractions[n] ?? 0) * half, ROCK_BASE - (fractions[n + 1] ?? 0) * h);
  return pts(...out);
}

/** One boulder of ice centred on `x`, `w` wide and `h` tall, with `cracks` of its cracks showing. */
function boulder(ctx: Ctx, x: number, w: number, h: number, cracks: number, time: number) {
  const b = ROCK_BASE;
  const half = w / 2;
  shadow(ctx, x + 1, b, w * 1.2);
  for (const [colour, fractions] of FACES) face(ctx, colour, corners(x, half, h, fractions));
  face(ctx, colors.snowLit, corners(x, half, h, GLINT), 0.3 + 0.3 * Math.sin(time / 1_300 + x));
  ctx.strokeStyle = colors.shadow;
  ctx.lineWidth = 0.4;
  ctx.globalAlpha = 0.75;
  for (const line of CRACKS.slice(0, cracks)) {
    ctx.beginPath();
    for (let n = 0; n + 1 < line.length; n += 2) {
      const px = x + (line[n] ?? 0) * w;
      const py = b - h + (line[n + 1] ?? 0) * h;
      if (n) ctx.lineTo(px, py);
      else ctx.moveTo(px, py);
    }
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

/** A shattered rock's heap of shards, `grown` from 0 just broken to 1 a whole rock again. */
function heap(ctx: Ctx, x: number, w: number, h: number, grown: number) {
  const b = ROCK_BASE;
  shadow(ctx, x + 1, b, w);
  for (const [dx, s] of [
    [-0.3, 0.5],
    [0.2, 0.6],
    [0, 0.8],
  ] as const) {
    const px = x + dx * w;
    const top = b - h * (0.15 + 0.5 * grown) * s;
    face(ctx, colors.ice, pts(px - w * 0.14, b, px, top, px, b));
    face(ctx, colors.slabShade, pts(px, b, px, top, px + w * 0.14, b));
  }
}

/** The three ice rocks as they stand at `time`: whole, cracked or growing back. */
export function rocks(ctx: Ctx, wear: readonly Rock[], time: number) {
  ROCKS.forEach((place, n) => {
    const rock = wear[n] ?? { hits: 0, brokeAt: -Infinity };
    if (standing(rock, time)) {
      const cracks = rock.hits >= ROCK_HITS ? 0 : rock.hits;
      boulder(ctx, place.x, place.w, place.h, cracks, time);
    } else {
      heap(ctx, place.x, place.w, place.h, (time - rock.brokeAt) / REGROW);
    }
  });
}
