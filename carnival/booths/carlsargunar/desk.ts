/**
 * The desk itself and the things that lie flat on it: a long wooden desk on
 * the snow with its shadow, a stack of books, the keyboard whose keys light as
 * the coder types, and the mouse.
 */
import { box, iso, pine, shadow } from '../../../src/northpole/diorama';
import { theme } from '../../../src/northpole/theme';
import type { Ctx } from './brushes';
import { DESK_TOP } from './screens';

const { colors } = theme;

/** The desk on the ground: from `gx` and `gy`, `w` along one and `d` along the other. */
const DESK = { gx: -20, gy: -12, w: 36, d: 11 };
/** The keyboard on the desk, in front of the monitor. */
const KEYBOARD = { gx: -5, gy: -5, w: 12, d: 3 };

/** The pines round the desk, a corner of the snowy world it stands in. */
export function pines(ctx: Ctx) {
  pine(ctx, 14, 58, 16);
  pine(ctx, 22, 52, 11);
  pine(ctx, 89, 64, 12);
}

/** The desk: its shadow on the snow, two solid ends and a thick wooden top. */
export function desk(ctx: Ctx) {
  const { gx, gy, w, d } = DESK;
  const middle = iso(gx + w / 2, gy + d / 2);
  shadow(ctx, middle.x, middle.y + 2, w + d + 4);
  box(ctx, gx + 0.5, gy + 0.5, 1.4, d - 1, DESK_TOP - 1, colors.cocoa, colors.wood, colors.cocoa);
  box(
    ctx,
    gx + w - 1.9,
    gy + 0.5,
    1.4,
    d - 1,
    DESK_TOP - 1,
    colors.cocoa,
    colors.wood,
    colors.cocoa,
  );
  box(ctx, gx + 2, gy + 0.6, w - 4, 0.6, DESK_TOP - 3, colors.cocoa, colors.cocoa, colors.cocoa, 2);
  box(ctx, gx, gy, w, d, 1.2, colors.gingerbread, colors.wood, colors.cocoa, DESK_TOP - 1.2);
}

/** A stack of three well-thumbed books at the front left of the desk. */
export function books(ctx: Ctx) {
  const covers = [colors.berry, colors.violet, colors.mint] as const;
  covers.forEach((cover, n) => {
    const shift = n === 1 ? 0.6 : 0;
    box(
      ctx,
      -19 + shift,
      -3.4 - shift,
      4.5,
      2.6,
      0.9,
      colors.cream,
      cover,
      colors.snowShade,
      DESK_TOP + n * 0.9,
    );
  });
}

/** Whether key `n` of the keyboard is pressed at `time`, typing faster at a higher `speed`. */
function pressed(n: number, time: number, speed: number) {
  const beat = Math.floor((time * speed) / 110);
  return (beat * 7 + n * 13) % 23 === 0 || (beat * 3 + n * 5) % 29 === 0;
}

/** The keyboard, its keys lighting up under the coder's fingers. */
export function keyboard(ctx: Ctx, time: number, speed: number) {
  const { gx, gy, w, d } = KEYBOARD;
  box(ctx, gx, gy, w, d, 0.5, colors.ink, colors.night, colors.shadow, DESK_TOP);
  let n = 0;
  for (let row = 0; row < 3; row++)
    for (let col = 0; col < 11; col++) {
      const key = iso(gx + 0.6 + col * 1.04, gy + 0.5 + row * 0.9, DESK_TOP + 0.55);
      ctx.fillStyle = pressed(n++, time, speed) ? colors.mint : colors.muted;
      ctx.globalAlpha = 0.75;
      ctx.fillRect(key.x - 0.35, key.y - 0.2, 0.7, 0.4);
    }
  ctx.globalAlpha = 1;
  const mouse = iso(gx + w + 2, gy + 1.5, DESK_TOP);
  ctx.fillStyle = colors.snowShade;
  ctx.beginPath();
  ctx.ellipse(mouse.x, mouse.y - 0.4, 1.1, 0.7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = colors.snowLit;
  ctx.beginPath();
  ctx.ellipse(mouse.x - 0.3, mouse.y - 0.6, 0.5, 0.3, 0, 0, Math.PI * 2);
  ctx.fill();
}
