/**
 * The Feuerzangenbowle itself: the iron fire-tongs rack across the kettle, the
 * sugarloaf on it, its soft blue-and-gold flame that flickers slowly and never
 * flashes, the golden caramel drips falling into the punch, and the steam that
 * always curls up from the kettle.
 */
import { glow } from '../../../src/northpole/diorama';
import { theme } from '../../../src/northpole/theme';
import { blob, type Ctx, face, line, pts } from './brushes';
import { KETTLE, LOAF, PUNCH, SUGAR } from './layout';

const { colors } = theme;

/** How far a drip lands to either side of the sugarloaf, by its number, so they don't all fall in one spot. */
export function dripX(k: number): number {
  return SUGAR.x + Math.sin(k * 2.3) * 2.2;
}

/** The fire-tongs rack lying across the rim: two iron bars, lit along their tops, with rings at the ends. */
export function rack(ctx: Ctx) {
  for (const lift of [0, 1.3]) {
    const a = { x: 28, y: 31 - lift };
    const b = { x: 72, y: 37.5 - lift };
    line(ctx, a, b, colors.ink, 0.9);
    line(ctx, { x: a.x, y: a.y - 0.3 }, { x: b.x, y: b.y - 0.3 }, colors.slabShade, 0.3);
  }
  ctx.strokeStyle = colors.ink;
  ctx.lineWidth = 0.6;
  for (const [x, y] of [
    [27, 30],
    [73, 36.5],
  ] as const) {
    ctx.beginPath();
    ctx.ellipse(x, y, 1.3, 1, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

/**
 * The sugarloaf on the rack, `left` of it still unmelted, dropping in from
 * `drop` above when fresh, glazed golden as much as the flame is `burning`.
 */
export function sugarloaf(ctx: Ctx, left: number, drop: number, burning: number) {
  const base = { x: SUGAR.x, y: SUGAR.y - drop * 9 };
  const h = LOAF * left;
  const r = 3.3 * (0.55 + 0.45 * left);
  blob(ctx, base.x, base.y, r, r * 0.4, colors.snowShade);
  face(ctx, colors.cream, pts(base.x - r, base.y, base.x, base.y - h, base.x, base.y + r * 0.4));
  face(
    ctx,
    colors.snowShade,
    pts(base.x, base.y - h, base.x + r, base.y, base.x, base.y + r * 0.4),
  );
  if (burning > 0) {
    face(
      ctx,
      colors.gold,
      pts(
        base.x - r,
        base.y,
        base.x,
        base.y - h * 0.6,
        base.x + r,
        base.y,
        base.x,
        base.y + r * 0.4,
      ),
      0.55 * burning,
    );
  }
}

/** The flame on the sugarloaf at `strength` from 0 to 1: blue tongues outside, gold within, all swaying slowly. */
export function flame(ctx: Ctx, strength: number, time: number) {
  if (strength <= 0) return;
  glow(ctx, SUGAR.x, SUGAR.y - 4, 6 + 7 * strength, strength);
  const tongue = (x: number, h: number, w: number, sway: number, colour: string, alpha: number) => {
    ctx.fillStyle = colour;
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.moveTo(x - w, SUGAR.y);
    ctx.quadraticCurveTo(x - w * 1.2 + sway, SUGAR.y - h * 0.6, x + sway, SUGAR.y - h);
    ctx.quadraticCurveTo(x + w * 1.2 + sway * 0.5, SUGAR.y - h * 0.5, x + w, SUGAR.y);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
  };
  for (let k = 0; k < 5; k++) {
    const x = SUGAR.x + (k - 2) * 1.6;
    const h =
      (7 + 8 * strength) *
      (0.85 + 0.15 * Math.sin(time / 760 + k * 1.7)) *
      (1 - Math.abs(k - 2) * 0.18);
    const sway = Math.sin(time / 1_000 + k * 1.3) * 1.2;
    tongue(x, h, 1.6, sway, k % 2 ? colors.violet : colors.ice, 0.42 * strength + 0.1);
  }
  for (let k = 0; k < 3; k++) {
    const x = SUGAR.x + (k - 1) * 1.3;
    const h = (4 + 6 * strength) * (0.85 + 0.15 * Math.sin(time / 640 + k * 2.1));
    tongue(x, h, 1.1, Math.sin(time / 900 + k) * 0.7, colors.gold, 0.6 * strength + 0.1);
  }
}

/** A drip of caramel `fall` of the way from the sugarloaf down into the punch. */
export function drip(ctx: Ctx, k: number, fall: number) {
  const x = dripX(k);
  const y = SUGAR.y + 0.5 + fall * (PUNCH.y + 2.5 - SUGAR.y - 0.5);
  blob(ctx, x, y, 0.55, 0.8, colors.gold);
  blob(ctx, x - 0.2, y - 0.25, 0.2, 0.25, colors.glow);
}

/** Steam curling up from the kettle all the time, thicker while the flame burns. */
export function steam(ctx: Ctx, time: number, strength: number) {
  for (let k = 0; k < 10; k++) {
    const period = 4_600 + k * 410;
    const rise = (time / period + k * 0.37) % 1;
    const x =
      KETTLE.x - 9 + ((k * 7) % 18) + Math.sin(time / 1_500 + k) * 2 + rise * 5 * Math.sin(k);
    const y = KETTLE.rim - 2 - rise * 30;
    const r = 2.5 + rise * 7;
    blob(ctx, x, y, r, r * 0.8, colors.cloud, (0.12 + 0.08 * strength) * Math.sin(Math.PI * rise));
  }
}
