/**
 * The little Franconian town behind the kettle: snowy half-timbered houses
 * round the market square with warm windows, and on a hill the dark outline of
 * a castle with one lit window.
 */
import { glow } from '../../../src/northpole/diorama';
import { theme } from '../../../src/northpole/theme';
import { type Ctx, face, line, pts } from './brushes';

const { colors } = theme;

/** One house: its left edge, the foot of its front, its width, wall height, gable height, roof colour. */
interface House {
  x: number;
  base: number;
  w: number;
  h: number;
  gable: number;
  roof: string;
}

/** The houses, back ones first so the nearer ones stand in front. */
const HOUSES: readonly House[] = [
  { x: 14, base: 57, w: 12, h: 10, gable: 8, roof: colors.cocoa },
  { x: 71, base: 56, w: 12, h: 10, gable: 8, roof: colors.berry },
  { x: 3, base: 64, w: 15, h: 12, gable: 10, roof: colors.berry },
  { x: 82, base: 63, w: 14, h: 12, gable: 9, roof: colors.cocoa },
];

/** The dark hill on the right and its castle, with one window lit, its glow breathing slowly. */
export function castle(ctx: Ctx, time: number) {
  face(ctx, colors.mountain, pts(52, 52, 66, 36, 80, 28, 90, 27, 100, 31, 100, 52));
  face(
    ctx,
    colors.snowShade,
    pts(70, 33, 80, 28, 90, 27, 100, 31, 100, 33, 90, 29.5, 80, 30.5),
    0.5,
  );
  const wall = colors.shadow;
  face(ctx, wall, pts(76, 29, 76, 21, 95, 21, 95, 29.5));
  // Battlements along the wall, and the two towers with their pointed roofs.
  for (let x = 76; x < 95; x += 2.5)
    face(ctx, wall, pts(x, 21, x, 19.6, x + 1.3, 19.6, x + 1.3, 21));
  face(ctx, wall, pts(78, 22, 78, 13, 82, 13, 82, 22));
  face(ctx, colors.night, pts(77.4, 13, 80, 7.5, 82.6, 13));
  face(ctx, wall, pts(87, 22, 87, 10, 92, 10, 92, 22));
  face(ctx, colors.night, pts(86.3, 10, 89.5, 3.5, 92.7, 10));
  const lit = 0.85 + 0.15 * Math.sin(time / 1_700);
  glow(ctx, 89.5, 14, 5, lit);
  face(ctx, colors.lantern, pts(88.8, 15.5, 88.8, 13, 90.2, 13, 90.2, 15.5), lit);
}

/** A half-timbered house: a cream gable front with dark beams, a shaded side, a snowy roof and lit windows. */
function house(ctx: Ctx, { x, base, w, h, gable, roof }: House, time: number) {
  const top = base - h;
  const deep = w * 0.45;
  const peak = { x: x + w / 2, y: top - gable };
  face(
    ctx,
    colors.slabShade,
    pts(x + w, base, x + w + deep, base - deep / 2, x + w + deep, top - deep / 2, x + w, top),
  );
  face(ctx, colors.cream, pts(x, base, x, top, peak.x, peak.y, x + w, top, x + w, base));
  // The timber frame: posts, a floor beam, and crossed braces between the windows.
  const beam = (a: number, b: number, c: number, d: number) => {
    line(ctx, { x: a, y: b }, { x: c, y: d }, colors.cocoa, 0.55);
  };
  for (const f of [0.02, 0.5, 0.98]) beam(x + w * f, base, x + w * f, top);
  beam(x, top, x + w, top);
  beam(x, top + h / 2, x + w, top + h / 2);
  beam(x + w * 0.02, top + h / 2, x + w * 0.5, top);
  beam(x + w * 0.98, top + h / 2, x + w * 0.5, top);
  beam(peak.x, peak.y, peak.x, top);
  for (const [fx, fy] of [
    [0.25, 0.75],
    [0.75, 0.75],
    [0.27, 0.27],
    [0.73, 0.27],
  ] as const) {
    const wx = x + w * fx;
    const wy = top + h * fy;
    const warm = 0.8 + 0.2 * Math.sin(time / 1_300 + wx);
    glow(ctx, wx, wy, 2.6, warm * 0.6);
    face(
      ctx,
      colors.lantern,
      pts(wx - 1.2, wy + 1.2, wx - 1.2, wy - 1.2, wx + 1.2, wy - 1.2, wx + 1.2, wy + 1.2),
      warm,
    );
  }
  // The roof running back from the gable, under its snow.
  face(
    ctx,
    roof,
    pts(
      peak.x,
      peak.y,
      peak.x + deep,
      peak.y - deep / 2,
      x + w + deep + 1,
      top - deep / 2 + 0.6,
      x + w + 1,
      top + 0.6,
    ),
  );
  face(
    ctx,
    colors.snow,
    pts(
      peak.x,
      peak.y - 0.4,
      peak.x + deep,
      peak.y - deep / 2 - 0.4,
      x + w + deep * 0.75,
      top - deep / 2 - 1.5,
      x + w * 0.85,
      top - 1.4,
    ),
  );
  line(ctx, { x: x - 0.8, y: top + 0.6 }, peak, colors.snowLit, 1);
  line(ctx, peak, { x: x + w + 0.8, y: top + 0.6 }, colors.snow, 1);
}

/** The houses round the market square. */
export function houses(ctx: Ctx, time: number) {
  for (const one of HOUSES) house(ctx, one, time);
}
