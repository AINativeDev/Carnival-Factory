/**
 * The three little elves who gather round the cart: they sway to the music at
 * rest, and when a spell bursts they stop whatever they were doing and party,
 * jumping and waving, just as the spell says.
 */
import { iso, shadow } from '../../../src/northpole/diorama';
import { theme } from '../../../src/northpole/theme';
import { type Ctx, disc, face } from './brushes';

const { colors } = theme;

/** Where each elf stands on the slab, clear of every spot the cart pops up on, and its hat's colour. */
const ELVES = [
  { gx: -8, gy: 21, hat: colors.berry },
  { gx: 21, gy: 8, hat: colors.violet },
  { gx: 21, gy: -8, hat: colors.mint },
] as const;

/** How high elf `n` is off the snow at `time`: a gentle sway, or bouncing jumps at a party. */
export function elfHop(n: number, time: number, party: number): number {
  const sway = Math.abs(Math.sin(time / 650 + n * 2.1)) * 0.6;
  const jump = Math.abs(Math.sin(time / 190 + n * 1.3)) * 4.5;
  return sway + jump * party;
}

/** One elf standing at (x, y), lifted `lift` off the snow, arms raised by `wave` from 0 to 1. */
function elf(
  ctx: Ctx,
  x: number,
  y: number,
  lift: number,
  wave: number,
  hat: string,
  time: number,
) {
  shadow(ctx, x, y, 5 - lift * 0.3);
  const feet = y - lift;
  disc(ctx, x - 0.9, feet - 0.4, 0.7, colors.cocoa);
  disc(ctx, x + 0.9, feet - 0.4, 0.7, colors.cocoa);
  // A tunic, lit on the left and shaded on the right.
  face(ctx, colors.pine, [
    { x: x - 2.2, y: feet - 1 },
    { x, y: feet - 6.4 },
    { x, y: feet - 1 },
  ]);
  face(ctx, colors.pineDark, [
    { x: x + 2.2, y: feet - 1 },
    { x, y: feet - 6.4 },
    { x, y: feet - 1 },
  ]);
  ctx.fillStyle = colors.gold;
  ctx.fillRect(x - 1.5, feet - 3, 3, 0.5);
  // Arms: down by the sides at rest, up and waving at a party.
  ctx.strokeStyle = colors.pine;
  ctx.lineWidth = 0.8;
  for (const side of [-1, 1]) {
    const swing = Math.sin(time / 160 + side) * 0.6 * wave;
    ctx.beginPath();
    ctx.moveTo(x + side * 0.9, feet - 4.6);
    ctx.lineTo(x + side * (2.2 + wave * 0.6), feet - 3 - wave * (3.6 + swing));
    ctx.stroke();
  }
  disc(ctx, x, feet - 7.4, 1.6, colors.cream);
  disc(ctx, x - 0.55, feet - 7.6, 0.22, colors.ink);
  disc(ctx, x + 0.55, feet - 7.6, 0.22, colors.ink);
  disc(ctx, x - 1, feet - 6.9, 0.35, colors.horizon, 0.7);
  // A floppy hat with a pom-pom.
  face(ctx, hat, [
    { x: x - 1.8, y: feet - 8.2 },
    { x: x + 1.8, y: feet - 8.2 },
    { x: x + 2.6, y: feet - 11.2 },
  ]);
  disc(ctx, x + 2.6, feet - 11.2, 0.6, colors.snow);
}

/** All three elves at `time`, partying as hard as `party`, from 0 to 1. */
export function elves(ctx: Ctx, time: number, party: number) {
  ELVES.forEach((spot, n) => {
    const at = iso(spot.gx, spot.gy);
    elf(ctx, at.x, at.y, elfHop(n, time, party), party, spot.hat, time);
  });
}
