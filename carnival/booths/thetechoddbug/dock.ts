/**
 * The little dock at the right of the harbour: a wooden pier, a cocoa hut
 * with a lit window and steam from its mugs, a string of lights, the sign
 * "Home is where the cocoa is", and the penguins who made it, standing there.
 */
import { box, glow, iso, shadow, stringLights } from '../../../src/northpole/diorama';
import { signFont, theme } from '../../../src/northpole/theme';
import { penguin, scarfOf } from './penguins';

const { colors } = theme;

/** How many of the penguins home stand on the pier at once. */
const ON_PIER = 6;

/** The cocoa hut on the snowy rim: walls, a lit window, a berry roof and steam. */
function hut(ctx: CanvasRenderingContext2D, time: number) {
  const foot = iso(19, -19);
  shadow(ctx, foot.x, foot.y + 1, 9);
  box(ctx, 16, -22, 5, 5, 6, colors.cocoa, colors.wood, colors.cocoa);
  const pane = iso(16, -17.5, 3.5);
  glow(ctx, pane.x + 1.5, pane.y, 5, 0.9);
  ctx.fillStyle = colors.lantern;
  ctx.fillRect(pane.x + 0.4, pane.y - 1.4, 2.4, 2);
  box(ctx, 15.5, -22.5, 6, 6, 1.4, colors.berry, colors.berry, colors.cocoa, 6);
  ctx.fillStyle = colors.snow;
  for (let n = 0; n < 3; n++) {
    const p = iso(18, -19.5, 9 + ((time / 700 + n * 1.3) % 4));
    ctx.globalAlpha = 0.35 * (1 - ((time / 700 + n * 1.3) % 4) / 4);
    ctx.beginPath();
    ctx.arc(p.x + Math.sin(time / 500 + n), p.y, 0.8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/** The pier's planks and posts, out from the rim into the water. */
function pier(ctx: CanvasRenderingContext2D) {
  box(ctx, 14, -18, 5, 9, 1.4, colors.gingerbread, colors.wood, colors.cocoa, -0.2);
  ctx.strokeStyle = colors.wood;
  ctx.lineWidth = 0.25;
  for (let gy = -17; gy < -9; gy += 1.5) {
    const a = iso(14, gy, 1.2);
    const b = iso(19, gy, 1.2);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
  for (const [gx, gy] of [
    [14, -9],
    [14, -18],
    [19, -9],
  ] as const) {
    box(ctx, gx - 0.4, gy - 0.4, 0.8, 0.8, 4, colors.gingerbread, colors.wood, colors.cocoa);
  }
}

/** The sign over the back of the pier, by the hut: "Home is where the cocoa is". */
function sign(ctx: CanvasRenderingContext2D) {
  const at = iso(13, -21, 10);
  const foot = iso(14, -18, 1.2);
  ctx.fillStyle = colors.wood;
  ctx.fillRect(at.x - 0.3, at.y, 0.6, foot.y - at.y);
  ctx.fillStyle = colors.cocoa;
  ctx.beginPath();
  ctx.roundRect(at.x - 11, at.y - 3.4, 22, 4, 0.8);
  ctx.fill();
  ctx.fillStyle = colors.cream;
  ctx.font = signFont('rounded', 2.1);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('Home is where the cocoa is', at.x, at.y - 1.4, 21);
}

/** The whole dock, with up to six of the `home` penguins standing on the pier, bobbing. */
export function dock(ctx: CanvasRenderingContext2D, time: number, home: number) {
  hut(ctx, time);
  pier(ctx);
  stringLights(
    ctx,
    [iso(14, -9, 4), iso(14, -12, 3.2), iso(14, -15, 3.2), iso(14, -18, 4), iso(16, -22, 6)],
    [colors.gold, colors.berry, colors.mint, colors.violet],
    time,
  );
  for (let n = 0; n < Math.min(home, ON_PIER); n++) {
    const p = iso(15.5 + (n % 2) * 2, -16.5 + n * 1.3, 1.2);
    penguin(ctx, p.x, p.y, 0.8, scarfOf(n), Math.sin(time / 300 + n) > 0.7);
  }
  sign(ctx);
}
