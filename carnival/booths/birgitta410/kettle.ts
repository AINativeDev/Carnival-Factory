/**
 * The hero: a giant copper kettle as tall as a two-storey house, standing in a
 * stone fire pit with logs glowing under it, full of steaming red punch, with
 * "Feuerzangenbowle" painted round its belly.
 */
import { drum, glow, shadow } from '../../../src/northpole/diorama';
import { signFont, theme } from '../../../src/northpole/theme';
import { blob, type Ctx, face, lettering, line, pts } from './brushes';
import { KETTLE, PIT, PUNCH } from './layout';

const { colors } = theme;

/** The logs in the pit: where each one lies, from end to end. */
const LOGS: readonly (readonly [number, number, number, number])[] = [
  [36, 66, 46, 71],
  [64, 66, 54, 71],
  [44, 72.5, 57, 72],
  [34, 69.5, 40, 66],
];

/** The stone fire pit, its glowing logs and the low flames licking the kettle's bottom. */
export function firePit(ctx: Ctx, time: number) {
  shadow(ctx, PIT.x + 4, PIT.y + 2, PIT.rx * 2.6);
  const stones = [colors.slab, colors.slabShade, colors.mountainFar];
  drum(ctx, PIT.x, PIT.y, PIT.rx, PIT.h, stones, 7, 0.4, colors.ink);
  const top = PIT.y - PIT.h;
  blob(ctx, PIT.x, top, PIT.rx - 2, (PIT.rx - 2) / 2, colors.cocoa);
  const embers = 0.75 + 0.25 * Math.sin(time / 1_100);
  blob(ctx, PIT.x, top + 1, PIT.rx - 4, (PIT.rx - 4) / 2.4, colors.berry, 0.55 * embers);
  blob(ctx, PIT.x, top + 1.5, PIT.rx - 7, (PIT.rx - 7) / 2.4, colors.lantern, 0.5 * embers);
  for (const [x1, y1, x2, y2] of LOGS) {
    line(ctx, { x: x1, y: y1 }, { x: x2, y: y2 }, colors.wood, 2.2);
    line(ctx, { x: x1, y: y1 - 0.5 }, { x: x2, y: y2 - 0.5 }, colors.gingerbread, 0.6, 0.7);
    blob(ctx, x2, y2, 0.9, 0.9, colors.lantern, embers);
  }
  // Low flames under the kettle, each swaying to its own slow beat.
  for (let k = 0; k < 7; k++) {
    const x = 38 + k * 4;
    const h = 3.2 + Math.sin(time / 700 + k * 1.9) * 1;
    const sway = Math.sin(time / 900 + k) * 0.6;
    const y = top + 2.5 + Math.abs(k - 3) * 0.4;
    face(ctx, colors.gold, pts(x - 1.3, y, x + sway, y - h, x + 1.3, y), 0.75);
    face(ctx, colors.glow, pts(x - 0.6, y, x + sway * 0.6, y - h * 0.55, x + 0.6, y), 0.8);
  }
  glow(ctx, PIT.x, top + 2, 12, embers * 0.6);
}

/** The kettle's outline, from the left of its rim round its belly and bottom to the right, and back. */
function outline(ctx: Ctx) {
  const { x, rim, rx, ry, bottom, bottomRx } = KETTLE;
  ctx.beginPath();
  ctx.moveTo(x - rx, rim);
  ctx.bezierCurveTo(x - rx - 5, rim + 7, x - rx - 4, bottom - 6, x - bottomRx, bottom);
  ctx.ellipse(x, bottom, bottomRx, bottomRx / 3, 0, Math.PI, 0, true);
  ctx.bezierCurveTo(x + rx + 4, bottom - 6, x + rx + 5, rim + 7, x + rx, rim);
  ctx.ellipse(x, rim, rx, ry, 0, 0, Math.PI, true);
  ctx.closePath();
}

/** The copper body: lit on the left, dark on the right, with riveted bands and its painted name. */
export function kettle(ctx: Ctx, time: number) {
  const { x, rim, rx, ry, bottom } = KETTLE;
  const copper = ctx.createLinearGradient(x - rx - 4, 0, x + rx + 4, 0);
  copper.addColorStop(0, colors.gingerbread);
  copper.addColorStop(0.2, colors.lantern);
  copper.addColorStop(0.38, colors.gingerbread);
  copper.addColorStop(0.8, colors.cocoa);
  copper.addColorStop(1, colors.cocoa);
  ctx.fillStyle = copper;
  outline(ctx);
  ctx.fill();
  ctx.save();
  outline(ctx);
  ctx.clip();
  // The fire's warm light on the kettle's bottom, and the riveted bands round it.
  glow(ctx, x, bottom + 3, 8, 0.4 + 0.1 * Math.sin(time / 1_100));
  for (const band of [rim + 9, bottom - 6]) {
    ctx.strokeStyle = colors.cocoa;
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.ellipse(x, band, rx + 6, ry + 1.5, 0, 0, Math.PI);
    ctx.stroke();
    for (let k = 1; k < 12; k++) {
      const a = (k / 12) * Math.PI;
      blob(
        ctx,
        x + Math.cos(a) * (rx + 6),
        band + Math.sin(a) * (ry + 1.5),
        0.35,
        0.35,
        colors.gold,
        0.8,
      );
    }
  }
  ctx.restore();
  // The name on a painted plaque round the belly, dark so the cream letters read on the copper.
  ctx.fillStyle = colors.cocoa;
  ctx.globalAlpha = 0.85;
  ctx.beginPath();
  ctx.roundRect(x - 15, rim + 15, 30, 5.4, 2.7);
  ctx.fill();
  ctx.globalAlpha = 1;
  const name = { x, y: rim + 17.8 };
  lettering(ctx, 'Feuerzangenbowle', name, 0.2, signFont('serif', 18), colors.cream, 27);
}

/** The rim and the punch inside it, with the ripples where caramel drips land. */
export function punch(ctx: Ctx, time: number, rings: readonly { x: number; age: number }[]) {
  const { x, rim, rx, ry } = KETTLE;
  blob(ctx, x, rim, rx, ry, colors.gold);
  blob(ctx, x - 0.4, rim - 0.2, rx - 0.8, ry - 0.5, colors.lantern);
  blob(ctx, x, rim + 0.3, rx - 1.6, ry - 0.9, colors.cocoa);
  blob(ctx, PUNCH.x, PUNCH.y, PUNCH.rx, PUNCH.ry, colors.berry);
  blob(ctx, PUNCH.x + 3, PUNCH.y + 1, PUNCH.rx - 4, PUNCH.ry - 1.5, colors.cocoa, 0.35);
  // The punch's surface shimmers gently in the flame's light.
  const shine = 0.25 + 0.1 * Math.sin(time / 1_400);
  blob(ctx, PUNCH.x - 5, PUNCH.y - 1.2, 4, 1, colors.horizon, shine);
  ctx.strokeStyle = colors.lantern;
  ctx.lineWidth = 0.35;
  for (const { x: at, age } of rings) {
    ctx.globalAlpha = 0.85 * (1 - age);
    ctx.beginPath();
    ctx.ellipse(at, PUNCH.y + 2.5, 0.8 + age * 4.5, (0.8 + age * 4.5) * 0.35, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}
