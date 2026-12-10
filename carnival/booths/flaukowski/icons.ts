/**
 * How each artifact looks: a little lit object drawn round its middle in a
 * box two units across, so the same drawing serves the big reveal over the
 * crystal and the tiny ones on the wagon's shelves. The first six are here,
 * the rest in `icons-more.ts`.
 */
import { theme } from '../../../src/northpole/theme';
import type { ArtifactShape } from './artifacts';
import { blob, type Ctx, disc, face, line, pts, sparkle } from './brushes';
import { book, compass, feather, hourglass, key, orb } from './icons-more';

const { colors } = theme;

/** A framed miniature painting of a moonlit mountain from another world. */
function painting(ctx: Ctx) {
  face(ctx, colors.gold, pts(-0.9, -0.75, 0.9, -0.75, 0.9, 0.75, -0.9, 0.75));
  face(ctx, colors.dusk, pts(-0.72, -0.57, 0.72, -0.57, 0.72, 0.57, -0.72, 0.57));
  face(ctx, colors.duskLow, pts(-0.72, 0.1, 0.72, 0.1, 0.72, 0.57, -0.72, 0.57));
  face(ctx, colors.mountain, pts(-0.72, 0.57, -0.2, -0.15, 0.25, 0.3, 0.45, 0.05, 0.72, 0.57));
  disc(ctx, 0.38, -0.3, 0.15, colors.mint);
  face(ctx, colors.cream, pts(-0.9, -0.75, 0.9, -0.75, 0.72, -0.57, -0.72, -0.57), 0.35);
}

/** A tall six-sided Kannaka crystal, its left facets in the light. */
function crystal(ctx: Ctx) {
  face(ctx, colors.mint, pts(0, -1, -0.45, -0.45, -0.45, 0.55, 0, 1));
  face(ctx, colors.violet, pts(0, -1, 0.45, -0.45, 0.45, 0.55, 0, 1));
  face(ctx, colors.snow, pts(0, -1, -0.15, -0.4, -0.15, 0.6, 0, 1), 0.55);
}

/** A folding tesseract: a cube inside a cube, their corners joined. */
function geometry(ctx: Ctx, time: number) {
  const turn = Math.sin(time / 1_400) * 0.15;
  const square = (r: number) =>
    [0, 1, 2, 3].map((k) => {
      const a = turn + Math.PI / 4 + (k * Math.PI) / 2;
      return { x: Math.cos(a) * r, y: Math.sin(a) * r };
    });
  const outer = square(0.95);
  const inner = square(0.45);
  outer.forEach((p, k) => {
    const q = inner.at(k);
    const after = outer.at((k + 1) % 4);
    const innerAfter = inner.at((k + 1) % 4);
    if (q) line(ctx, p, q, colors.gold, 0.08);
    if (after) line(ctx, p, after, colors.violet, 0.13);
    if (q && innerAfter) line(ctx, q, innerAfter, colors.mint, 0.1);
  });
}

/** A holographic memory: a cone of mint light over a small base, a snowflake turning in it. */
function hologram(ctx: Ctx, time: number) {
  face(ctx, colors.mint, pts(-0.25, 0.7, 0.25, 0.7, 0.85, -0.9, -0.85, -0.9), 0.3);
  blob(ctx, 0, 0.8, 0.5, 0.2, colors.slabShade);
  blob(ctx, 0, 0.72, 0.4, 0.14, colors.mint, 0.8);
  const spin = time / 1_600;
  for (let k = 0; k < 3; k++) {
    const a = spin + (k * Math.PI) / 3;
    const dx = Math.cos(a) * 0.4;
    const dy = Math.sin(a) * 0.4;
    line(ctx, { x: -dx, y: -0.25 - dy }, { x: dx, y: -0.25 + dy }, colors.snow, 0.08);
  }
}

/** A stone tablet carved with a golden spiral glyph. */
function glyph(ctx: Ctx) {
  face(ctx, colors.slabShade, pts(-0.7, -0.95, 0.7, -0.95, 0.75, 0.95, -0.75, 0.95));
  face(ctx, colors.slab, pts(-0.7, -0.95, -0.4, -0.95, -0.45, 0.95, -0.75, 0.95));
  ctx.strokeStyle = colors.gold;
  ctx.lineWidth = 0.1;
  ctx.beginPath();
  for (let k = 0; k <= 24; k++) {
    const a = k * 0.45;
    const r = 0.06 + k * 0.022;
    const p = { x: Math.cos(a) * r, y: -0.1 + Math.sin(a) * r };
    if (k) ctx.lineTo(p.x, p.y);
    else ctx.moveTo(p.x, p.y);
  }
  ctx.stroke();
  line(ctx, { x: -0.4, y: 0.65 }, { x: 0.4, y: 0.65 }, colors.gold, 0.08);
}

/** A clockwork daydreamer: a brass gear turning slowly, with a little propeller on top. */
function invention(ctx: Ctx, time: number) {
  const turn = time / 2_000;
  for (let k = 0; k < 8; k++) {
    const a = turn + (k * Math.PI) / 4;
    disc(ctx, Math.cos(a) * 0.62, 0.15 + Math.sin(a) * 0.62, 0.17, colors.gold);
  }
  disc(ctx, 0, 0.15, 0.62, colors.gold);
  disc(ctx, 0, 0.15, 0.3, colors.cocoa);
  disc(ctx, -0.1, 0.05, 0.12, colors.glow);
  line(ctx, { x: 0, y: -0.45 }, { x: 0, y: -0.75 }, colors.wood, 0.1);
  const blade = Math.cos(time / 180) * 0.45;
  line(ctx, { x: -blade, y: -0.8 }, { x: blade, y: -0.8 }, colors.mint, 0.12);
}

/** Each shape's drawing, looked up by the artifact's shape. */
const SHAPES = new Map<ArtifactShape, (ctx: Ctx, time: number) => void>([
  ['painting', painting],
  ['crystal', crystal],
  ['geometry', geometry],
  ['hologram', hologram],
  ['glyph', glyph],
  ['invention', invention],
  ['orb', orb],
  ['key', key],
  ['book', book],
  ['compass', compass],
  ['feather', feather],
  ['hourglass', hourglass],
]);

/** Draws an artifact of `shape` round (x, y), `r` units from its middle to its edge, with a soft glint. */
export function artifact(
  ctx: Ctx,
  shape: ArtifactShape,
  x: number,
  y: number,
  r: number,
  time: number,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(r, r);
  SHAPES.get(shape)?.(ctx, time);
  ctx.restore();
  const glint = 0.5 + 0.5 * Math.sin(time / 700 + x);
  sparkle(ctx, x - r * 0.55, y - r * 0.6, r * 0.28, colors.snow, 0.35 + 0.4 * glint);
}
