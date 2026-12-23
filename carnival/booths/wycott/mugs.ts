/**
 * The painted mugs on the counter and the flavour jars on their barrels. Each
 * mug wears a little Christmas scene on a night-blue panel (a tree, a star, a
 * snowman, a candle), and each jar shows its flavour: chocolate, nutmeg and
 * cinnamon. The order bubble draws them small with the same functions.
 */
import { drum, glow, type Point, shadow } from '../../../src/northpole/diorama';
import { canvasFont, theme } from '../../../src/northpole/theme';
import { BARREL_HEIGHT, MUG_HEIGHT } from './layout';

const { colors } = theme;

/** Each flavour: its name, what's in the jar and the colour of its lid. */
export const FLAVOURS = [
  { name: 'chocolate', fill: colors.cocoa, lid: colors.berry },
  { name: 'nutmeg', fill: colors.gingerbread, lid: colors.mint },
  { name: 'cinnamon', fill: colors.wood, lid: colors.gold },
] as const;

/** A five-pointed star round (x, y), `r` across its points. */
export function star(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.beginPath();
  for (let n = 0; n < 10; n++) {
    const a = -Math.PI / 2 + (n * Math.PI) / 5;
    const k = n % 2 ? r * 0.45 : r;
    ctx.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k);
  }
  ctx.closePath();
  ctx.fill();
}

/** Mug `scene`'s little painting (a tree, a star, a snowman or a candle), centred on (x, y), `s` across. */
function painting(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, scene: number) {
  ctx.fillStyle = colors.night;
  ctx.beginPath();
  ctx.roundRect(x - s / 2, y - s / 2, s, s, s * 0.2);
  ctx.fill();
  const u = s / 10;
  if (scene === 0) {
    ctx.fillStyle = colors.pine;
    ctx.beginPath();
    ctx.moveTo(x, y - 3.5 * u);
    ctx.lineTo(x + 3 * u, y + 3 * u);
    ctx.lineTo(x - 3 * u, y + 3 * u);
    ctx.fill();
    ctx.fillStyle = colors.gold;
    star(ctx, x, y - 3.5 * u, 1.4 * u);
  } else if (scene === 1) {
    ctx.fillStyle = colors.gold;
    star(ctx, x, y, 3.8 * u);
  } else if (scene === 2) {
    ctx.fillStyle = colors.snow;
    ctx.beginPath();
    ctx.arc(x, y + 1.6 * u, 2.4 * u, 0, Math.PI * 2);
    ctx.arc(x, y - 2 * u, 1.6 * u, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = colors.berry;
    ctx.fillRect(x - 1.6 * u, y - 0.8 * u, 3.2 * u, 0.7 * u);
  } else {
    ctx.fillStyle = colors.berry;
    ctx.fillRect(x - 1.1 * u, y - 1 * u, 2.2 * u, 4.4 * u);
    ctx.fillStyle = colors.glow;
    ctx.beginPath();
    ctx.ellipse(x, y - 2.4 * u, 0.9 * u, 1.5 * u, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

/**
 * A mug standing on `base`, `k` times its counter size, lifted `lift` and
 * ringed with warm light when `lit`: lit left, shaded right, milk at its rim.
 */
export function drawMug(
  ctx: CanvasRenderingContext2D,
  base: Point,
  scene: number,
  k: number,
  lift: number,
  lit: boolean,
) {
  const w = 4.4 * k;
  const h = MUG_HEIGHT * k;
  if (k === 1) shadow(ctx, base.x, base.y, w * 1.2);
  if (lit) glow(ctx, base.x, base.y - h / 2 - lift, 6, 1);
  const top = base.y - h - lift;
  ctx.strokeStyle = colors.snowShade;
  ctx.lineWidth = 0.8 * k;
  ctx.beginPath();
  ctx.arc(base.x + w / 2, top + h * 0.45, h * 0.26, -Math.PI / 2, Math.PI / 2);
  ctx.stroke();
  ctx.fillStyle = colors.cream;
  ctx.fillRect(base.x - w / 2, top, w, h);
  ctx.fillStyle = colors.snowShade;
  ctx.fillRect(base.x + w * 0.2, top, w * 0.3, h);
  ctx.fillStyle = colors.snowLit;
  ctx.beginPath();
  ctx.ellipse(base.x, top, w / 2, w / 5, 0, 0, Math.PI * 2);
  ctx.fill();
  painting(ctx, base.x - w * 0.05, top + h * 0.55, w * 0.7, scene);
}

/** The flavour's mark on its jar or in an order: a chocolate bar, a nutmeg or two cinnamon sticks. */
export function flavourMark(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  s: number,
  flavour: number,
) {
  if (flavour === 0) {
    ctx.fillStyle = colors.cocoa;
    ctx.fillRect(x - s / 2, y - s * 0.35, s, s * 0.7);
    ctx.strokeStyle = colors.gingerbread;
    ctx.lineWidth = s * 0.08;
    ctx.beginPath();
    ctx.moveTo(x, y - s * 0.35);
    ctx.lineTo(x, y + s * 0.35);
    ctx.moveTo(x - s / 2, y);
    ctx.lineTo(x + s / 2, y);
    ctx.stroke();
  } else if (flavour === 1) {
    ctx.fillStyle = colors.gingerbread;
    ctx.beginPath();
    ctx.ellipse(x, y, s * 0.42, s * 0.34, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = colors.cocoa;
    ctx.lineWidth = s * 0.07;
    ctx.beginPath();
    ctx.arc(x - s * 0.1, y, s * 0.22, -1, 1.2);
    ctx.stroke();
  } else {
    ctx.fillStyle = colors.wood;
    ctx.fillRect(x - s / 2, y - s * 0.3, s, s * 0.22);
    ctx.fillRect(x - s / 2, y + s * 0.08, s, s * 0.22);
    ctx.fillStyle = colors.gingerbread;
    ctx.fillRect(x + s * 0.38, y - s * 0.3, s * 0.12, s * 0.22);
    ctx.fillRect(x + s * 0.38, y + s * 0.08, s * 0.12, s * 0.22);
  }
}

/** A flavour's barrel on the snow with its jar on top, its name below, and a warm ring when `lit`. */
export function drawJar(
  ctx: CanvasRenderingContext2D,
  base: Point,
  flavour: number,
  lit: boolean,
  time: number,
) {
  const { fill, lid, name } = FLAVOURS[flavour] ?? FLAVOURS[0];
  shadow(ctx, base.x, base.y, 9);
  drum(
    ctx,
    base.x,
    base.y,
    3.8,
    BARREL_HEIGHT,
    [colors.wood, colors.cocoa],
    4,
    0.3,
    colors.gingerbread,
  );
  const jarFoot = base.y - BARREL_HEIGHT;
  const bob = lit ? 1 + Math.sin(time / 200) * 0.3 : 0;
  if (lit) glow(ctx, base.x, jarFoot - 3, 7, 1);
  drum(ctx, base.x, jarFoot - bob, 2.6, 4.6, [fill], 1, 0, fill);
  drum(ctx, base.x, jarFoot - 4.6 - bob, 2.8, 1.1, [lid], 1, 0, lid);
  ctx.fillStyle = colors.cream;
  ctx.fillRect(base.x - 1.9, jarFoot - 3.6 - bob, 3.8, 2.6);
  flavourMark(ctx, base.x, jarFoot - 2.3 - bob, 2.2, flavour);
  ctx.save();
  ctx.translate(base.x, base.y + 3.4);
  ctx.scale(0.12, 0.12);
  ctx.font = canvasFont('body', 'bold');
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = colors.night;
  ctx.fillText(name, 0, 0, 100);
  ctx.restore();
}
