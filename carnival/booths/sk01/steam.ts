/**
 * What drifts through the air round the booth: steam curling up off hot
 * cocoa, snow falling over the slab, and the burst of sprinkles and
 * marshmallows a tap throws. Where each piece is comes from plain functions of
 * `time`, tested in booth.test.ts, so nothing here keeps any state.
 */
import { theme } from '../../../src/northpole/theme';
import { type Ctx, dot } from './brush';

const { colors } = theme;

/** How long, in ms, one wisp of steam takes to rise and fade. */
const WISP = 2_600;

/**
 * Where wisp `n` of a rising plume is, `height` tall, at `time`: how far up
 * it has risen (0 to 1), its sideways sway and how strongly it shows. `lean`,
 * from -1 to 1, bends the plume's top that way, towards the pointer.
 */
export function wispAt(n: number, time: number, lean: number) {
  const rise = ((((time + n * 870) % WISP) + WISP) % WISP) / WISP;
  const sway = Math.sin(rise * 5 + n * 2.1 + time / 900) * (0.8 + rise * 1.6);
  return { rise, sway: sway + lean * rise * rise * 6, alpha: Math.sin(rise * Math.PI) * 0.55 };
}

/** A plume of `count` wisps of steam rising `height` from (x, y), bent by `lean`. */
export function steam(
  ctx: Ctx,
  x: number,
  y: number,
  time: number,
  lean: number,
  count: number,
  height: number,
) {
  for (let n = 0; n < count; n++) {
    const offset = (n - (count - 1) / 2) * 1.8;
    for (let k = 0; k < 4; k++) {
      const wisp = wispAt(n, time - k * 120, lean);
      dot(
        ctx,
        x + offset + wisp.sway,
        y - wisp.rise * height,
        0.8 + wisp.rise * 1.6,
        colors.snowLit,
        wisp.alpha * (1 - k * 0.22),
      );
    }
  }
}

/** How many snowflakes fall over the booth. */
const FLAKES = 22;

/** Where snowflake `n` is at `time`, in the square's units, and how big it is. */
export function flakeAt(n: number, time: number) {
  const speed = 5 + (n % 5) * 1.6;
  const fall = (((time / 1_000) * speed + n * 37) % 110) - 5;
  const x = (n * 47 + Math.sin(time / 1_700 + n) * 3 + 100) % 100;
  return { x, y: fall, r: 0.35 + (n % 3) * 0.2 };
}

/** The snow falling over everything, gently. */
export function snow(ctx: Ctx, time: number) {
  for (let n = 0; n < FLAKES; n++) {
    const flake = flakeAt(n, time);
    dot(ctx, flake.x, flake.y, flake.r, colors.snow, 0.85);
  }
}

/** How long, in ms, a tap's burst of sprinkles flies. */
export const BURST = 800;

/** The burst's pieces: marshmallows in cream and sprinkles in the bright accents. */
const PIECES = [colors.cream, colors.berry, colors.gold, colors.mint, colors.cream, colors.violet];

/**
 * Where piece `n` of a burst is, `age` ms after the tap at (x, y): flung out
 * round a ring, falling a little and fading, or undefined once it has gone.
 */
export function pieceAt(n: number, age: number, x: number, y: number) {
  if (age < 0 || age >= BURST) return undefined;
  const t = age / BURST;
  const angle = (n / 10) * Math.PI * 2 + 0.4;
  const reach = 3 + 9 * Math.sqrt(t);
  return {
    x: x + Math.cos(angle) * reach,
    y: y + Math.sin(angle) * reach * 0.8 + t * t * 6,
    alpha: 1 - t,
  };
}

/** A tap's burst of marshmallows and sprinkles at (x, y), `age` ms after the tap. */
export function burst(ctx: Ctx, x: number, y: number, age: number) {
  for (let n = 0; n < 10; n++) {
    const piece = pieceAt(n, age, x, y);
    if (!piece) return;
    const color = PIECES.at(n % PIECES.length) ?? colors.cream;
    dot(ctx, piece.x, piece.y, n % 2 ? 0.8 : 1.3, color, piece.alpha);
  }
}
