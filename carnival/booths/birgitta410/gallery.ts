/**
 * The wooden gallery that runs round the kettle's rim: its plank deck, the
 * legs it stands on, the railing in front with string lights that chase
 * slowly along it, the ladder up from the snow, and the rum barrel the elf
 * dips its ladle in.
 */
import { drum } from '../../../src/northpole/diorama';
import { theme } from '../../../src/northpole/theme';
import { blob, type Ctx, line, onRing } from './brushes';
import { BARREL, GALLERY } from './layout';

const { colors } = theme;

/** The bulbs' colours, in turn along the railing. */
const BULBS = [colors.lantern, colors.berry, colors.gold, colors.mint];

/** The gallery's legs and its whole deck, drawn before the kettle so the kettle stands in front of its back. */
export function deckBehind(ctx: Ctx) {
  const { x, y, rx, ry } = GALLERY;
  for (const side of [-1, 1]) {
    const leg = x + side * (rx - 1.5);
    line(ctx, { x: leg, y }, { x: leg, y: 63 }, colors.cocoa, 1.4);
    line(ctx, { x: leg - 0.4, y }, { x: leg - 0.4, y: 63 }, colors.wood, 0.5);
  }
  blob(ctx, x, y + 1.2, rx, ry, colors.cocoa);
  blob(ctx, x, y, rx, ry, colors.wood);
  blob(ctx, x - 1, y - 0.4, rx - 2, ry - 1, colors.gingerbread, 0.35);
}

/** The front of the deck in front of the kettle, its edge and the railing with its chasing lights. */
export function deckFront(ctx: Ctx, time: number) {
  const { x, y, rx, ry, inner } = GALLERY;
  const innerRy = (ry * inner) / rx;
  // The deck's front edge, then the planks of its front half between the kettle and the edge.
  ctx.fillStyle = colors.cocoa;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI);
  ctx.ellipse(x, y + 1.4, rx, ry, 0, Math.PI, 0, true);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = colors.wood;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI);
  ctx.ellipse(x, y, inner, innerRy, 0, Math.PI, 0, true);
  ctx.closePath();
  ctx.fill();
  for (let k = 1; k < 14; k++) {
    const a = (k / 14) * Math.PI;
    line(ctx, onRing(x, y, inner, innerRy, a), onRing(x, y, rx, ry, a), colors.cocoa, 0.25, 0.6);
  }
  // The railing: posts round the front, and a rail along their tops with the lights on it.
  const posts = 11;
  const rail = (a: number) => {
    const p = onRing(x, y, rx - 0.6, ry - 0.3, a);
    return { x: p.x, y: p.y - 3.6 };
  };
  for (let k = 0; k <= posts; k++) {
    const a = (k / posts) * Math.PI;
    line(ctx, onRing(x, y, rx - 0.6, ry - 0.3, a), rail(a), colors.cocoa, 0.6);
  }
  ctx.strokeStyle = colors.wood;
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  for (let k = 0; k <= 30; k++) {
    const p = rail((k / 30) * Math.PI);
    if (k) ctx.lineTo(p.x, p.y);
    else ctx.moveTo(p.x, p.y);
  }
  ctx.stroke();
  const bulbs = 18;
  for (let k = 0; k < bulbs; k++) {
    const p = rail(((k + 0.5) / bulbs) * Math.PI);
    // A soft wave of light travels slowly along the string: each bulb only brightens and dims.
    const chase = 0.5 + 0.5 * Math.max(0, Math.cos(k * 0.55 - time / 700));
    blob(ctx, p.x, p.y + 0.7, 1.4, 1.4, colors.glow, 0.25 * chase);
    blob(
      ctx,
      p.x,
      p.y + 0.7,
      0.55,
      0.55,
      BULBS[k % BULBS.length] ?? colors.lantern,
      0.45 + 0.55 * chase,
    );
  }
}

/** The ladder from the snow up to the gallery's front left. */
export function ladder(ctx: Ctx) {
  const top = { x: 25.5, y: 41 };
  const foot = { x: 22.5, y: 64 };
  for (const side of [-1.3, 1.3]) {
    line(
      ctx,
      { x: top.x + side, y: top.y },
      { x: foot.x + side * 1.3, y: foot.y },
      colors.cocoa,
      0.7,
    );
  }
  for (let k = 1; k < 9; k++) {
    const f = k / 9;
    const cx = top.x + (foot.x - top.x) * f;
    const cy = top.y + (foot.y - top.y) * f;
    line(
      ctx,
      { x: cx - 1.3 - f * 0.4, y: cy },
      { x: cx + 1.3 + f * 0.4, y: cy },
      colors.wood,
      0.55,
    );
  }
}

/** The rum barrel on the gallery, its hoops gold, the rum's surface rippling while the ladle `dip`s in. */
export function barrel(ctx: Ctx, dip: number) {
  const { x, y, rx, h } = BARREL;
  drum(ctx, x, y, rx, h, [colors.wood, colors.gingerbread], 4, 0.2, colors.cocoa);
  for (const band of [1, h - 1]) {
    ctx.strokeStyle = colors.gold;
    ctx.lineWidth = 0.35;
    ctx.beginPath();
    ctx.ellipse(x, y - band, rx, rx / 2, 0, 0, Math.PI);
    ctx.stroke();
  }
  blob(ctx, x, y - h, rx - 0.6, (rx - 0.6) / 2, colors.gingerbread, 0.8);
  if (dip > 0.3)
    blob(ctx, x, y - h, (rx - 0.6) * dip, ((rx - 0.6) * dip) / 2.4, colors.glow, 0.5 * dip);
}
