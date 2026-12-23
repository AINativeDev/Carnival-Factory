/**
 * The three vintage stout barrels at the front left: oak staves lit on the
 * left, iron hoops, a painted band with the barrel's name, snow on the lid,
 * and a brass tap. The chosen one glows and pours its stout into a glass, and
 * the one under the pointer glows softly too. The stout glass itself is
 * drawn here, since the chair beside the ice keeps it after.
 */
import { drum, glow, type Point, shadow } from '../../../src/northpole/diorama';
import { signFont, theme } from '../../../src/northpole/theme';
import { blob, type Ctx, face, lettering, line, pts } from './brushes';
import { BARREL, BARRELS, barrelAt } from './layout';

const { colors } = theme;

/** A glass of stout with its foot at `at`: dark stout `full` of the way up (0 to 1), a creamy head, and a band of the barrel's colour. */
export function stout(ctx: Ctx, at: Point, band: string, full: number) {
  const { x, y } = at;
  shadow(ctx, x + 0.4, y + 0.2, 2.6);
  // The glass, a little wider at the top, shaded on the right.
  face(ctx, colors.snowShade, pts(x - 1, y, x + 1, y, x + 1.3, y - 3.6, x - 1.3, y - 3.6), 0.55);
  const top = y - 3.4 * full;
  if (full > 0) {
    face(
      ctx,
      colors.cocoa,
      pts(
        x - 0.9,
        y - 0.15,
        x + 0.9,
        y - 0.15,
        x + 0.9 + 0.3 * full,
        top,
        x - 0.9 - 0.3 * full,
        top,
      ),
    );
    face(
      ctx,
      colors.ink,
      pts(x + 0.2, y - 0.15, x + 0.9, y - 0.15, x + 0.9 + 0.3 * full, top, x + 0.2, top),
      0.5,
    );
    blob(ctx, x, top, 1 + 0.3 * full, 0.45, colors.cream);
  }
  line(ctx, { x: x - 1.05, y: y - 1.5 }, { x: x + 1.05, y: y - 1.5 }, band, 0.4);
  blob(ctx, x - 0.6, y - 2.4, 0.15, 0.7, colors.snowLit, 0.6);
}

/** One barrel standing at `at`: staves, hoops, its band and name, a lid of snow and its tap. */
function barrel(ctx: Ctx, at: Point, label: string, band: string) {
  const { rx, h } = BARREL;
  const { x, y } = at;
  shadow(ctx, x + 1, y + 0.6, rx * 2.6);
  drum(ctx, x, y, rx, h, [colors.gingerbread, colors.wood], 7, 0.3, colors.wood);
  // The lid's rings, and snow heaped on it.
  ctx.strokeStyle = colors.cocoa;
  ctx.lineWidth = 0.25;
  ctx.beginPath();
  ctx.ellipse(x, y - h, rx * 0.8, rx * 0.4, 0, 0, Math.PI * 2);
  ctx.stroke();
  blob(ctx, x - 0.5, y - h - 0.2, rx * 0.65, rx * 0.3, colors.snowLit);
  for (const z of [0.12, 0.88]) {
    ctx.strokeStyle = colors.ink;
    ctx.lineWidth = 0.55;
    ctx.beginPath();
    ctx.ellipse(x, y - h * z, rx, rx / 2, 0, 0, Math.PI);
    ctx.stroke();
  }
  // The painted band across the middle with the barrel's name on it.
  ctx.strokeStyle = band;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.ellipse(x, y - h * 0.58, rx, rx / 2, 0, Math.PI * 0.12, Math.PI * 0.88);
  ctx.stroke();
  lettering(
    ctx,
    label,
    { x, y: y - h * 0.58 + 1.75 },
    0.13,
    signFont('slab', 14),
    colors.cream,
    rx * 1.6,
  );
  // The brass tap, low on the front.
  const tap = { x: x + 0.4, y: y - h * 0.3 + rx / 2 };
  blob(ctx, tap.x, tap.y, 0.7, 0.55, colors.gold);
  face(
    ctx,
    colors.gold,
    pts(
      tap.x - 0.25,
      tap.y,
      tap.x + 0.25,
      tap.y,
      tap.x + 0.25,
      tap.y + 1.3,
      tap.x - 0.25,
      tap.y + 1.3,
    ),
  );
  line(ctx, { x: tap.x, y: tap.y - 0.4 }, { x: tap.x + 0.5, y: tap.y - 1.6 }, colors.gold, 0.4);
  blob(ctx, tap.x + 0.5, tap.y - 1.7, 0.35, 0.35, colors.cocoa);
}

/** Where barrel `n`'s tap pours: just under its spout. */
export function spoutOf(n: number): Point {
  const barrel = BARRELS.at(n) ?? { x: 0, y: 0 };
  return { x: barrel.x + 0.4, y: barrel.y - BARREL.h * 0.3 + BARREL.rx / 2 + 1.3 };
}

/**
 * The three barrels, left to right. The `chosen` one glows, the one under
 * `look` glows softly, and until the visitor sits down the chosen tap pours
 * into a glass in front of it, filling over `pouring` (0 to 1).
 */
export function barrels(
  ctx: Ctx,
  chosen: number | undefined,
  look: Point | undefined,
  pouring: number | undefined,
) {
  const hovered = look && barrelAt(look);
  BARRELS.forEach((b, n) => {
    if (n === chosen) glow(ctx, b.x, b.y - BARREL.h / 2, 9);
    else if (n === hovered) glow(ctx, b.x, b.y - BARREL.h / 2, 7, 0.6);
    barrel(ctx, b, b.label, b.band);
  });
  const tapped = chosen === undefined ? undefined : BARRELS.at(chosen);
  if (!tapped || chosen === undefined || pouring === undefined) return;
  const spout = spoutOf(chosen);
  const glass = { x: spout.x + 0.2, y: tapped.y + BARREL.rx / 2 + 1.8 };
  if (pouring < 1) line(ctx, spout, { x: spout.x, y: glass.y - 3.4 * pouring }, colors.cocoa, 0.35);
  stout(ctx, glass, tapped.band, pouring);
}
