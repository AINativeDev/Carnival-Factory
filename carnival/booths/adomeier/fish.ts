/**
 * A fish of the lake, drawn as each species looks: a gold perch with dark
 * bars, a silvery speckled crappie, an olive-gold walleye with its big eye, a
 * green northern pike with pale spots, and the long barred muskie. The lake
 * shows them leaping, and the angler's line lifts them out.
 */
import type { Point } from '../../../src/northpole/diorama';
import { theme } from '../../../src/northpole/theme';
import { blob, type Ctx, face, pts } from './brushes';
import type { Species } from './catch';

const { colors } = theme;

/** How a species is painted: its back, its belly, its markings, how slim it is, and bars or spots. */
interface Look {
  species: Species;
  back: string;
  belly: string;
  marks: string;
  slim: number;
  bars: boolean;
}

/** The yellow perch: gold with dark bars, and the look any fish falls back to. */
const PERCH: Look = {
  species: 'perch',
  back: colors.gold,
  belly: colors.cream,
  marks: colors.pineDark,
  slim: 0.34,
  bars: true,
};

/** How each species in the lake is painted. */
const LOOKS: readonly Look[] = [
  PERCH,
  {
    species: 'crappie',
    back: colors.snowShade,
    belly: colors.snowLit,
    marks: colors.ink,
    slim: 0.42,
    bars: false,
  },
  {
    species: 'walleye',
    back: colors.gingerbread,
    belly: colors.glow,
    marks: colors.cocoa,
    slim: 0.27,
    bars: true,
  },
  {
    species: 'northern pike',
    back: colors.pine,
    belly: colors.cream,
    marks: colors.cream,
    slim: 0.2,
    bars: false,
  },
  {
    species: 'muskie',
    back: colors.hill,
    belly: colors.snowLit,
    marks: colors.mountain,
    slim: 0.2,
    bars: true,
  },
];

/** How long a fish of `inches` is drawn, in the drawing's units: big fish look big, but still fit by the hole. */
export function drawnLength(inches: number): number {
  return 4 + Math.min(inches, 54) * 0.14;
}

/**
 * A `species` fish `length` long centred on `at`, its head towards `turn`
 * radians (0 points right), its tail flicking by `wiggle`.
 */
export function fish(
  ctx: Ctx,
  species: Species,
  at: Point,
  length: number,
  turn: number,
  wiggle: number,
) {
  const look = LOOKS.find((each) => each.species === species) ?? PERCH;
  const half = length / 2;
  const tall = length * look.slim;
  ctx.save();
  ctx.translate(at.x, at.y);
  ctx.rotate(turn);
  ctx.globalAlpha = 1;
  const flick = wiggle * tall * 0.6;
  face(
    ctx,
    look.back,
    pts(
      -half * 0.8,
      0,
      -half - tall * 0.5,
      -tall * 0.75 + flick,
      -half - tall * 0.3,
      flick,
      -half - tall * 0.5,
      tall * 0.75 + flick,
    ),
  );
  blob(ctx, 0, 0, half, tall / 2, look.back);
  blob(ctx, half * 0.05, tall * 0.18, half * 0.82, tall * 0.28, look.belly);
  // A fin along the back.
  face(
    ctx,
    look.back,
    pts(-half * 0.3, -tall * 0.4, half * 0.1, -tall * 0.85, half * 0.35, -tall * 0.4),
  );
  if (look.bars) {
    for (let n = 0; n < 5; n++) {
      const x = -half * 0.55 + n * half * 0.25;
      face(
        ctx,
        look.marks,
        pts(x, -tall * 0.45, x + half * 0.08, -tall * 0.45, x + half * 0.03, tall * 0.1),
        0.6,
      );
    }
  } else {
    for (let n = 0; n < 6; n++) {
      blob(
        ctx,
        -half * 0.5 + (n % 3) * half * 0.35,
        (n < 3 ? -0.15 : 0.05) * tall,
        0.22,
        0.17,
        look.marks,
        0.7,
      );
    }
  }
  blob(
    ctx,
    half * 0.62,
    -tall * 0.1,
    Math.max(0.35, tall * 0.12),
    Math.max(0.35, tall * 0.12),
    colors.ink,
  );
  blob(ctx, half * 0.64, -tall * 0.13, 0.13, 0.13, colors.snowLit);
  ctx.restore();
}
