/**
 * The hot chocolate machine, the booth's hero: a tall gingerbread-coloured
 * vending machine on the snow, its cream sign lettered HOT CHOCOLATE, a warm
 * lit hatch with a spout where the mug stands, a bubbling thermometer, three
 * flavour buttons, string lights along its top and a big steaming mug on its
 * roof, so it reads as hot chocolate even a few pixels across on the map.
 */
import { box, drum, iso, shadow, stringLights } from '../../../src/northpole/diorama';
import { canvasFont, theme } from '../../../src/northpole/theme';
import { type Ctx, dot, FACE, letter, onFace, onFront, panel } from './brush';
import { steam } from './steam';

const { colors } = theme;

/** How wide the machine's front is, in the slab's units. */
const WIDTH = 28;
/** How tall the machine stands, in the slab's units: brush.ts starts its front (FACE) at this height. */
const HEIGHT = 42;
const DEPTH = 10;

/** Where the spout's tip is on the machine's front. */
export const SPOUT = { u: 14, v: 22.5 };
/** Where the mug's foot stands on the drip tray, under the spout. */
export const TRAY = { u: 14, v: 38.5 };

/** The machine's body: a lit front facing the lower left, a shaded side and a snowy top. */
function body(ctx: Ctx) {
  const foot = iso(FACE.gx + WIDTH / 2, FACE.gy - DEPTH / 2);
  shadow(ctx, foot.x + 4, foot.y + 2, 46);
  box(
    ctx,
    FACE.gx,
    FACE.gy - DEPTH,
    WIDTH,
    DEPTH,
    HEIGHT,
    colors.snowShade,
    colors.gingerbread,
    colors.cocoa,
  );
  // A snow cap, lying a little short of every edge.
  box(
    ctx,
    FACE.gx + 0.6,
    FACE.gy - DEPTH + 0.6,
    WIDTH - 1.2,
    DEPTH - 1.2,
    1.2,
    colors.snowLit,
    colors.snow,
    colors.snowShade,
    HEIGHT,
  );
}

/** The sign across the machine's top: the booth's name, and its boast below. */
function sign(ctx: Ctx) {
  panel(ctx, 2, 2.5, WIDTH - 4, 9, colors.cream);
  panel(ctx, 2, 10, WIDTH - 4, 1.5, colors.berry);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = canvasFont('title', 'bold');
  ctx.fillStyle = colors.cocoa;
  letter(ctx, 'HOT CHOCOLATE', WIDTH / 2, 6.8, 0.115, WIDTH - 5);
  ctx.font = canvasFont('small', 'bold');
  ctx.fillStyle = colors.cream;
  letter(ctx, '★ best in town ★', WIDTH / 2, 14, 0.18, WIDTH - 6);
}

/** The lit hatch the mug stands in, with the spout at its top and a drip tray at its foot. */
function hatch(ctx: Ctx, time: number) {
  panel(ctx, 5.5, 17, 17, 24, colors.ink);
  // The warm lamp inside the hatch, breathing slowly.
  ctx.fillStyle = colors.lantern;
  ctx.globalAlpha = 0.28 + 0.06 * Math.sin(time / 1_300);
  ctx.beginPath();
  ctx.ellipse(SPOUT.u, 20, 7, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  // The spout.
  panel(ctx, SPOUT.u - 3.5, 17, 7, 3, colors.slab);
  panel(ctx, SPOUT.u - 1.3, 19.5, 2.6, 3, colors.slabShade);
  // The drip tray and its grill.
  panel(ctx, 5, TRAY.v, 18, 2.6, colors.slab);
  ctx.fillStyle = colors.slabShade;
  for (let u = 7; u < 22; u += 2) ctx.fillRect(u, TRAY.v + 0.8, 0.8, 1.2);
}

/** A thermometer down the front's left, its red line bobbing as the cocoa keeps hot. */
function thermometer(ctx: Ctx, time: number) {
  panel(ctx, 1.6, 18, 2.6, 18, colors.cream);
  const top = 23 + 1.5 * Math.sin(time / 700);
  ctx.fillStyle = colors.berry;
  ctx.fillRect(2.5, top, 0.8, 35 - top);
  dot(ctx, 2.9, 35.6, 1.4, colors.berry);
}

/** The flavour buttons down the front's right, one glowing in turn, slowly. */
function buttons(ctx: Ctx, time: number) {
  const lit = Math.floor(time / 1_400) % 3;
  [colors.berry, colors.gold, colors.mint].forEach((color, n) => {
    const v = 20 + n * 5;
    dot(ctx, 25.2, v, 1.6, colors.cocoa);
    dot(ctx, 25.2, v, 1.15, color, n === lit ? 1 : 0.55);
    if (n === lit) dot(ctx, 25.2, v, 2.6, colors.glow, 0.25);
  });
  // The coin slot.
  panel(ctx, 24.2, 34, 2, 3.4, colors.cocoa);
  panel(ctx, 24.9, 34.6, 0.6, 2.2, colors.ink);
}

/** The big steaming mug on the roof, the machine's sign to the whole North Pole. */
function roofMug(ctx: Ctx, time: number) {
  const at = iso(FACE.gx + WIDTH / 2, FACE.gy - DEPTH / 2, HEIGHT + 1);
  ctx.strokeStyle = colors.cream;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(at.x + 5.5, at.y - 4.5, 2.6, -Math.PI / 2, Math.PI / 2);
  ctx.stroke();
  drum(ctx, at.x, at.y, 6, 9, [colors.cream, colors.berry], 3, time / 4_000, colors.cocoa);
  ctx.fillStyle = colors.gingerbread;
  ctx.beginPath();
  ctx.ellipse(at.x - 1, at.y - 9.4, 3, 1.1, 0, 0, Math.PI * 2);
  ctx.fill();
  steam(ctx, at.x, at.y - 10, time, 0, 3, 9);
}

/** The whole machine, lit for `time`. */
export function machine(ctx: Ctx, time: number) {
  body(ctx);
  onFront(ctx, () => {
    sign(ctx);
    hatch(ctx, time);
    thermometer(ctx, time);
    buttons(ctx, time);
    panel(ctx, 0, HEIGHT - 2.5, WIDTH, 2.5, colors.cocoa);
  });
  const bulbs = Array.from({ length: 8 }, (_, n) => {
    const u = (n / 7) * WIDTH;
    return onFace(u, 0.8 + Math.sin((n / 7) * Math.PI) * 1.4);
  });
  stringLights(ctx, bulbs, [colors.gold, colors.berry, colors.mint, colors.glow], time);
  roofMug(ctx, time);
}
