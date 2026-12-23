/**
 * The heart of the booth: a luminous crystal turning slowly above a carved
 * pedestal in front of the storefront, a ring of motes orbiting it. It leans
 * towards the pointer, glows brighter as the pointer nears, and swells for a
 * moment each time a tap summons an artifact.
 */
import { box, iso, type Point, shadow } from '../../../src/northpole/diorama';
import { theme } from '../../../src/northpole/theme';
import { blob, type Ctx, disc, face, halo, sparkle } from './brushes';

const { colors } = theme;

/** Where the crystal floats on screen when nothing pulls at it. */
export const CRYSTAL: Point = { x: 46, y: 59 };
/** How far, in units, the crystal leans towards the pointer at most. */
const LEAN = 2;

/** Where the crystal is at `time`: bobbing gently, leaning a little towards the pointer if there is one. */
export function crystalAt(time: number, look: Point | undefined): Point {
  const bob = Math.sin(time / 1_100) * 1.2;
  if (!look) return { x: CRYSTAL.x, y: CRYSTAL.y + bob };
  const dx = look.x - CRYSTAL.x;
  const dy = look.y - CRYSTAL.y;
  const far = Math.hypot(dx, dy) || 1;
  const pull = Math.min(LEAN, far / 10);
  return { x: CRYSTAL.x + (dx / far) * pull, y: CRYSTAL.y + bob + (dy / far) * pull };
}

/** How brightly the crystal shines, from 1 at rest up to 1.6 with the pointer right on it. */
export function brightness(look: Point | undefined): number {
  if (!look) return 1;
  const far = Math.hypot(look.x - CRYSTAL.x, look.y - CRYSTAL.y);
  return 1 + 0.6 * Math.max(0, 1 - far / 30);
}

/** The carved pedestal the crystal floats over, with violet glyph bands and a mint glow on its top. */
export function pedestal(ctx: Ctx, time: number) {
  const foot = iso(7, 11);
  shadow(ctx, foot.x + 1, foot.y + 1.5, 12);
  box(ctx, 4, 8, 6, 6, 2, colors.slab, colors.snowShade, colors.slabShade);
  box(ctx, 5, 9, 4, 4, 6, colors.snowLit, colors.slab, colors.slabShade, 2);
  face(ctx, colors.violet, [iso(5, 13, 5), iso(9, 13, 5), iso(9, 13, 5.8), iso(5, 13, 5.8)], 0.8);
  face(ctx, colors.violet, [iso(9, 13, 5), iso(9, 9, 5), iso(9, 9, 5.8), iso(9, 13, 5.8)], 0.5);
  const top = iso(7, 11, 8);
  blob(ctx, top.x, top.y, 3.4, 1.5, colors.mint, 0.45 + 0.15 * Math.sin(time / 900));
}

/** One mote of the orbit at `time`: where it is, and whether it passes in front of the crystal. */
function mote(centre: Point, time: number, k: number) {
  const a = time / 1_800 + (k * Math.PI * 2) / 7;
  const rise = Math.sin(time / 1_300 + k * 1.7) * 2;
  return {
    x: centre.x + Math.cos(a) * 10,
    y: centre.y + 2 + Math.sin(a) * 3 + rise,
    front: Math.sin(a) > 0,
    k,
  };
}

const MOTE_COLOURS = [colors.mint, colors.gold, colors.violet] as const;

function drawMote(ctx: Ctx, m: { x: number; y: number; k: number }) {
  const colour = MOTE_COLOURS[m.k % MOTE_COLOURS.length] ?? colors.mint;
  disc(ctx, m.x, m.y, 1.4, colour, 0.25);
  disc(ctx, m.x, m.y, 0.55, colour, 0.95);
}

/** The motes behind the crystal, drawn before it so it hides them. */
export function backMotes(ctx: Ctx, centre: Point, time: number) {
  for (let k = 0; k < 7; k++) {
    const m = mote(centre, time, k);
    if (!m.front) drawMote(ctx, m);
  }
}

/** The motes in front of the crystal, drawn after it. */
export function frontMotes(ctx: Ctx, centre: Point, time: number) {
  for (let k = 0; k < 7; k++) {
    const m = mote(centre, time, k);
    if (m.front) drawMote(ctx, m);
  }
}

/**
 * The turning crystal at `centre`: a six-sided double point whose facets catch
 * the light from the upper left as they come round, `glow` from 1 up, and
 * `swell` above 1 for a moment after a summoning.
 */
export function crystal(ctx: Ctx, centre: Point, time: number, glow: number, swell: number) {
  halo(ctx, centre.x, centre.y, 13 * swell, colors.mint, 0.7 * glow);
  halo(ctx, centre.x, centre.y, 7 * swell, colors.violet, 0.5 * glow);
  const turn = time / 2_600;
  const w = 3.6 * swell;
  const up = { x: centre.x, y: centre.y - 7 * swell };
  const down = { x: centre.x, y: centre.y + 5.5 * swell };
  const rim = (k: number) => {
    const a = turn + (k * Math.PI) / 3;
    return { x: centre.x + Math.cos(a) * w, y: centre.y + Math.sin(a) * w * 0.3, a };
  };
  for (let k = 0; k < 6; k++) {
    const a = rim(k);
    const b = rim(k + 1);
    const mid = turn + ((k + 0.5) * Math.PI) / 3;
    if (Math.sin(mid) <= 0) continue;
    const lit = -Math.cos(mid);
    const upper = lit > 0.3 ? colors.snowLit : lit > -0.3 ? colors.mint : colors.violet;
    const lower = lit > 0.3 ? colors.mint : lit > -0.3 ? colors.violet : colors.dusk;
    face(ctx, upper, [up, a, b], 0.92);
    face(ctx, lower, [a, b, down], 0.92);
  }
  sparkle(ctx, centre.x - 1.2, centre.y - 3.5, 1.5 + 0.4 * Math.sin(time / 600), colors.snow, 0.8);
}
