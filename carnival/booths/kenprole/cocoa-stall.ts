/**
 * The classic holiday market stall at the rink's left: a dark green and gold
 * striped roof on two posts, a wooden counter lined with mugs of hot
 * chocolate under whipped cream, steam curling off them, a lantern, and the
 * stall's tiny sign over it all, its owner's words on two lines.
 */
import { box, glow, iso, shadow } from '../../../src/northpole/diorama';
import { theme } from '../../../src/northpole/theme';
import { label } from './lettering';

const { colors } = theme;

/** The stall's footprint on the slab, its counter's height and how high its roof is. */
const STALL = { gx: -22, gy: 11, w: 9, d: 9, counter: 4, roof: 11 };

/** The striped roof: dark green with gold stripes down its front, and a scalloped edge. */
function roof(ctx: CanvasRenderingContext2D) {
  const { gx, gy, w, d, roof: lift } = STALL;
  box(
    ctx,
    gx - 0.5,
    gy - 0.5,
    w + 1,
    d + 1,
    1.4,
    colors.pineDark,
    colors.pine,
    colors.pineDark,
    lift,
  );
  for (let k = 0; k < 5; k++) {
    const from = gx - 0.5 + ((w + 1) * (k * 2 + 1)) / 10;
    box(
      ctx,
      from,
      gy + d + 0.45,
      (w + 1) / 10,
      0.1,
      1.4,
      colors.gold,
      colors.gold,
      colors.gold,
      lift,
    );
  }
  ctx.fillStyle = colors.gold;
  for (let k = 0; k < 6; k++) {
    const p = iso(gx - 0.5 + ((w + 1) * (k + 0.5)) / 6, gy + d + 0.5, lift);
    ctx.beginPath();
    ctx.arc(p.x, p.y, 0.8, 0, Math.PI);
    ctx.fill();
  }
}

/** A mug of cocoa on the counter at (gx, gy), whipped cream on top and steam curling up at `time`. */
function mug(ctx: CanvasRenderingContext2D, gx: number, gy: number, time: number, n: number) {
  const p = iso(gx, gy, STALL.counter);
  ctx.fillStyle = n % 2 ? colors.berry : colors.snow;
  ctx.fillRect(p.x - 0.7, p.y - 1.6, 1.4, 1.6);
  ctx.fillStyle = colors.cocoa;
  ctx.fillRect(p.x - 0.7, p.y - 1.7, 1.4, 0.3);
  ctx.fillStyle = colors.cream;
  ctx.beginPath();
  ctx.arc(p.x, p.y - 1.7, 0.75, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = colors.snowLit;
  ctx.lineWidth = 0.35;
  for (let k = 0; k < 2; k++) {
    const rise = (time / 1800 + n * 0.31 + k * 0.5) % 1;
    ctx.globalAlpha = 0.6 * (1 - rise);
    const y = p.y - 2.6 - rise * 4;
    const sway = Math.sin(time / 500 + n + k) * 0.6;
    ctx.beginPath();
    ctx.moveTo(p.x + sway * 0.3, y + 1.2);
    ctx.quadraticCurveTo(p.x + 0.9 + sway, y + 0.6, p.x + sway * 0.5, y);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

/** The whole stall at `time`, with its sign above. */
export function drawCocoaStall(ctx: CanvasRenderingContext2D, time: number) {
  const { gx, gy, w, d, counter, roof: lift } = STALL;
  const foot = iso(gx + w / 2, gy + d / 2);
  shadow(ctx, foot.x + 2, foot.y + 1, 22);
  glow(ctx, foot.x - 2, foot.y - 5, 12, 0.9);
  box(ctx, gx, gy, w, d, lift, colors.wood, colors.cocoa, colors.cocoa);
  box(ctx, gx + 0.8, gy, w - 0.8, d - 0.8, lift - 0.2, colors.shadow, colors.lantern, colors.cocoa);
  for (const [px, py] of [
    [gx + w - 0.6, gy + d - 0.6],
    [gx, gy + d - 0.6],
  ] as const)
    box(ctx, px, py, 0.6, 0.6, lift, colors.wood, colors.wood, colors.cocoa);
  box(ctx, gx, gy + d - 1.6, w, 1.6, counter, colors.cream, colors.gingerbread, colors.wood);
  box(ctx, gx + w - 1.6, gy, 1.6, d - 1.6, counter, colors.cream, colors.gingerbread, colors.wood);
  for (let n = 0; n < 4; n++) mug(ctx, gx + 1.2 + n * 2.1, gy + d - 0.8, time, n);
  for (let n = 0; n < 2; n++) mug(ctx, gx + w - 0.8, gy + 2 + n * 2.6, time, n + 4);
  const lamp = iso(gx + 1, gy + d, lift - 1.5);
  glow(ctx, lamp.x, lamp.y, 4, 0.85 + 0.15 * Math.sin(time / 900));
  ctx.fillStyle = colors.lantern;
  ctx.beginPath();
  ctx.arc(lamp.x, lamp.y, 0.7, 0, Math.PI * 2);
  ctx.fill();
  roof(ctx);
  const board = iso(gx + w / 2, gy + d / 2, lift + 1.4);
  ctx.fillStyle = colors.wood;
  ctx.fillRect(board.x - 6, board.y - 2.5, 0.5, 2.5);
  ctx.fillRect(board.x + 5.5, board.y - 2.5, 0.5, 2.5);
  ctx.fillStyle = colors.cream;
  ctx.beginPath();
  ctx.roundRect(board.x - 8.5, board.y - 8.2, 17, 6, 1);
  ctx.fill();
  label(
    ctx,
    'No double axels',
    { x: board.x, y: board.y - 6.6, height: 2, width: 15.5 },
    colors.pineDark,
    'center',
    true,
  );
  label(
    ctx,
    'before cocoa',
    { x: board.x, y: board.y - 4, height: 2, width: 15.5 },
    colors.berry,
    'center',
    true,
  );
}
