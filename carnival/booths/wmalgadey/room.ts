/**
 * The arcade itself: a dark room with a panelled back wall, a window onto the
 * snowy North Pole night with the northern lights, the "Neon Arcade" sign
 * humming over everything, and a checked floor with a strip of violet neon
 * where it meets the wall. Everything is lit by the neon and the screens.
 */
import { iso, pine } from '../../../src/northpole/diorama';
import { signFont, theme } from '../../../src/northpole/theme';
import { blob, type Ctx, face, line, neon, pts, rect } from './brushes';

const { colors } = theme;

/** Where the back wall meets the floor, down the 100-high drawing. */
const WALL_FOOT = 62;

/** How brightly the neon hums at `time`, from 0 to 1: a slow swell, never a blink. */
export function hum(time: number, phase = 0): number {
  return 0.75 + 0.25 * Math.sin(time / 1_300 + phase);
}

/** The back wall: dark panels, a wainscot and the neon strip along its foot. */
export function wall(ctx: Ctx, time: number) {
  rect(ctx, 0, 0, 100, WALL_FOOT, colors.night);
  for (let x = 6; x < 100; x += 12.5) rect(ctx, x, 0, 0.4, 54, colors.surface, 0.7);
  rect(ctx, 0, 54, 100, 8, colors.surface);
  rect(ctx, 0, 54, 100, 0.6, colors.mountain);
  const strength = hum(time, 1);
  line(ctx, { x: 0, y: WALL_FOOT }, { x: 100, y: WALL_FOOT }, colors.violet, 2.4, 0.18 * strength);
  line(ctx, { x: 0, y: WALL_FOOT }, { x: 100, y: WALL_FOOT }, colors.violet, 0.6, strength);
}

/** The window onto the North Pole: dusk sky, the northern lights, a snowy hill, a pine and falling snow. */
export function northWindow(ctx: Ctx, time: number) {
  rect(ctx, 3.2, 14.2, 17.6, 19.6, colors.wood);
  rect(ctx, 4, 15, 16, 18, colors.dusk);
  rect(ctx, 4, 27, 16, 6, colors.duskLow);
  ctx.save();
  ctx.beginPath();
  ctx.rect(4, 15, 16, 18);
  ctx.clip();
  for (let band = 0; band < 2; band++) {
    ctx.strokeStyle = band ? colors.violet : colors.aurora;
    ctx.lineWidth = 1.6;
    ctx.globalAlpha = 0.35;
    ctx.beginPath();
    for (let x = 4; x <= 20; x += 2)
      ctx.lineTo(x, 19 + band * 2.5 + Math.sin(x / 3 + time / 1_800 + band) * 1.6);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  face(ctx, colors.snow, pts(4, 33, 4, 29.5, 9, 28, 14, 29.6, 20, 28.4, 20, 33));
  pine(ctx, 16.5, 30.5, 6);
  for (let k = 0; k < 9; k++) {
    const fall = (time / (3_200 + k * 260) + k * 0.37) % 1;
    const x = 4.5 + ((k * 7.3) % 15) + Math.sin(time / 900 + k) * 0.6;
    blob(ctx, x, 15 + fall * 18, 0.32, 0.32, colors.snow, 0.85);
  }
  ctx.restore();
  rect(ctx, 11.8, 15, 0.4, 18, colors.wood);
  rect(ctx, 4, 23.8, 16, 0.4, colors.wood);
  rect(ctx, 2.6, 33.2, 18.8, 1.3, colors.snowLit);
}

/** The "Neon Arcade" sign along the top, swelling slowly, with a mint tube under it. */
export function neonSign(ctx: Ctx, time: number) {
  const strength = hum(time);
  neon(
    ctx,
    'NEON ARCADE',
    { x: 50, y: 6.8 },
    0.2,
    signFont('rounded', 40),
    colors.violet,
    strength,
    62,
  );
  const under = hum(time, 2.2);
  line(ctx, { x: 26, y: 11.6 }, { x: 74, y: 11.6 }, colors.mint, 2, 0.16 * under);
  line(ctx, { x: 26, y: 11.6 }, { x: 74, y: 11.6 }, colors.mint, 0.5, under);
}

/** The floor: dark checked tiles seen from the world's angle, glossy with the neon. */
export function floor(ctx: Ctx) {
  rect(ctx, 0, WALL_FOOT, 100, 100 - WALL_FOOT, colors.ink);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, WALL_FOOT, 100, 100 - WALL_FOOT);
  ctx.clip();
  const tile = 6;
  for (let i = -8; i < 8; i++)
    for (let j = -8; j < 8; j++) {
      if ((i + j) % 2 === 0) continue;
      const [gx, gy] = [i * tile, j * tile];
      face(
        ctx,
        colors.surface,
        [iso(gx, gy), iso(gx + tile, gy), iso(gx + tile, gy + tile), iso(gx, gy + tile)],
        0.6,
      );
    }
  ctx.restore();
}
