/**
 * Everything round the cabin and the lake: snowy pines at the back of the
 * slab, the rustic sign hung over the scene with its smaller board beneath,
 * and the snow that drifts down over all of it.
 */
import { pine } from '../../../src/northpole/diorama';
import { signFont, theme } from '../../../src/northpole/theme';
import { blob, board, type Ctx, lettering, line } from './brushes';

const { colors } = theme;

/** The pines behind the cabin and round the lake: where each stands, and how tall. */
const PINES: readonly (readonly [x: number, y: number, h: number])[] = [
  [29, 56, 15],
  [20, 61, 10],
  [74, 54.5, 17],
  [83, 59.5, 13],
  [89.5, 64.5, 8],
];

/** The snowy pines, back ones first. */
export function pines(ctx: Ctx) {
  for (const [x, y, h] of PINES) pine(ctx, x, y, h);
}

/** The big sign, "Barrel Brews & Fishing", and the smaller board hung under it. */
export function signs(ctx: Ctx, time: number) {
  const sway = Math.sin(time / 1700) * 0.25;
  board(ctx, 11, 2, 78, 9.5, colors.wood, colors.cocoa);
  lettering(
    ctx,
    'Barrel Brews & Fishing',
    { x: 50, y: 7 },
    0.42,
    signFont('slab', 16),
    colors.cream,
    72,
  );
  // Two little fish carved at the ends of the big sign.
  for (const x of [15.5, 84.5]) {
    blob(ctx, x, 6.8, 1.6, 0.8, colors.gold);
    blob(ctx, x + (x < 50 ? -1.8 : 1.8), 6.8, 0.6, 0.9, colors.gold);
  }
  const hang = { x: 50 + sway, y: 11.3 };
  line(ctx, { x: 30, y: 11.3 }, { x: hang.x - 18, y: 13.4 }, colors.ink, 0.25);
  line(ctx, { x: 70, y: 11.3 }, { x: hang.x + 18, y: 13.4 }, colors.ink, 0.25);
  board(ctx, hang.x - 23, 13.2, 46, 5, colors.gingerbread, colors.cocoa);
  lettering(
    ctx,
    'The stouts are aged. The fish can wait.',
    { x: hang.x, y: 15.8 },
    0.2,
    signFont('serif', 14, true, true),
    colors.ink,
    42,
  );
}

/** Snow drifting down over the whole square, each flake at its own pace and sway. */
export function snowfall(ctx: Ctx, time: number) {
  for (let k = 0; k < 42; k++) {
    const speed = 0.004 + (k % 5) * 0.0012;
    const y = (k * 23.7 + time * speed) % 104;
    const x = (k * 37.3 + Math.sin(time / 1500 + k) * 2.5 + 100) % 100;
    const r = 0.25 + (k % 3) * 0.13;
    blob(ctx, x, y - 2, r, r, colors.snow, 0.75);
  }
}
