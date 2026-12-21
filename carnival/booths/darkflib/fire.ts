/**
 * The crackling fire at the heart of Club Flib: its ring of stones and logs,
 * flames that sway slowly and flare when a fresh log lands, embers that rise
 * all the time and drift towards the pointer, the burst of sparks a tap can
 * send up, the log thrown from the woodpile, and smoke curling out of the vent.
 */
import { drum, glow, type Point } from '../../../src/northpole/diorama';
import { theme } from '../../../src/northpole/theme';
import { blob, type Ctx, face, line, towards } from './brushes';
import { FIRE } from './layout';
import { VENT } from './pavilion';

const { colors } = theme;

/** The warm pool the fire throws on the snow and the guests, stronger as it flares. */
export function firelight(ctx: Ctx, time: number, flare: number) {
  const breathe = 0.85 + 0.15 * Math.sin(time / 700);
  glow(ctx, FIRE.x, FIRE.y - 3, 20 + flare * 8, breathe * (0.9 + flare * 0.5));
}

/** The ring of stones round the pit, with logs crossed inside it, glowing at their ends. */
export function pit(ctx: Ctx, time: number) {
  drum(
    ctx,
    FIRE.x,
    FIRE.y + 1,
    FIRE.rx,
    2.2,
    [colors.slab, colors.slabShade, colors.hill],
    7,
    0.3,
    colors.ink,
  );
  blob(ctx, FIRE.x, FIRE.y - 1.2, FIRE.rx - 1.4, (FIRE.rx - 1.4) / 2, colors.berry, 0.45);
  for (const [dx, dy, ex, ey] of [
    [-4, -0.5, 3.5, -2.5],
    [-3.5, -2.5, 4, -0.8],
  ] as const) {
    line(
      ctx,
      { x: FIRE.x + dx, y: FIRE.y + dy },
      { x: FIRE.x + ex, y: FIRE.y + ey },
      colors.cocoa,
      1.8,
    );
  }
  const ember = 0.55 + 0.25 * Math.sin(time / 900);
  blob(ctx, FIRE.x, FIRE.y - 1.5, 3.4, 1.3, colors.lantern, ember);
}

/** One tongue of flame from its foot at (x, y), `h` tall and `w` wide each side, leaning by `sway`. */
function tongue(
  ctx: Ctx,
  x: number,
  y: number,
  h: number,
  w: number,
  sway: number,
  colour: string,
  alpha: number,
) {
  ctx.fillStyle = colour;
  ctx.globalAlpha = alpha;
  ctx.beginPath();
  ctx.moveTo(x - w, y);
  ctx.quadraticCurveTo(x - w * 1.3 + sway, y - h * 0.55, x + sway, y - h);
  ctx.quadraticCurveTo(x + w * 1.3 + sway * 0.5, y - h * 0.5, x + w, y);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;
}

/** The flames, swaying slowly, `flare` from 0 to 1 taller when a log has just landed. */
export function flames(ctx: Ctx, time: number, flare: number) {
  const base = FIRE.y - 1.5;
  const tall = 1 + flare * 0.6;
  const layers = [
    { colour: colors.berry, n: 5, h: 15, w: 2.5, alpha: 0.85 },
    { colour: colors.gingerbread, n: 4, h: 12.5, w: 2.1, alpha: 0.9 },
    { colour: colors.gold, n: 3, h: 9, w: 1.7, alpha: 0.95 },
    { colour: colors.glow, n: 2, h: 5, w: 1.3, alpha: 0.9 },
  ];
  for (const { colour, n, h, w, alpha } of layers) {
    for (let k = 0; k < n; k++) {
      const x = FIRE.x + (k - (n - 1) / 2) * 2.2;
      const lick = 0.8 + 0.2 * Math.sin(time / 330 + k * 2.1 + n) * Math.sin(time / 510 + k);
      const sway = Math.sin(time / 800 + k * 1.4) * 1.1;
      const edge = 1 - Math.abs(k - (n - 1) / 2) * 0.16;
      tongue(ctx, x, base, h * tall * lick * edge, w, sway, colour, alpha);
    }
  }
}

/**
 * Embers rising from the fire all the time, in loops of their own; while the
 * pointer is over the booth they drift towards it as they rise.
 */
export function embers(ctx: Ctx, time: number, look: Point | undefined) {
  for (let k = 0; k < 14; k++) {
    const period = 2_600 + ((k * 397) % 1_500);
    const rise = (time / period + k * 0.29) % 1;
    const start = { x: FIRE.x + Math.sin(k * 2.7) * 3, y: FIRE.y - 4 };
    const free = {
      x: start.x + Math.sin(time / 600 + k) * 3 + Math.sin(k) * 6,
      y: start.y - rise * 34,
    };
    const at = look ? towards(free, look, rise * 0.75) : free;
    blob(
      ctx,
      at.x,
      at.y,
      0.45,
      0.45,
      k % 3 ? colors.gold : colors.lantern,
      Math.sin(Math.PI * rise) * 0.9,
    );
  }
}

/** A tap's burst of sparks `p` of the way through: a fountain from the fire, falling back as it fades. */
export function sparkBurst(ctx: Ctx, p: number) {
  for (let k = 0; k < 40; k++) {
    const angle = -Math.PI / 2 + Math.sin(k * 1.9) * 0.9;
    const speed = 30 + ((k * 13) % 17);
    const t = p * (0.8 + ((k * 7) % 5) / 10);
    const x = FIRE.x + Math.cos(angle) * speed * t;
    const y = FIRE.y - 6 + Math.sin(angle) * speed * t + 28 * t * t;
    glow(ctx, x, y, 2.4, (1 - p) * 0.8);
    blob(ctx, x, y, 0.95, 0.95, k % 2 ? colors.gold : colors.glow, 1 - p);
    line(
      ctx,
      { x, y },
      { x: x - Math.cos(angle) * 1.5, y: y - Math.sin(angle) * 1.5 + 0.6 },
      colors.lantern,
      0.4,
      (1 - p) * 0.7,
    );
  }
}

/** The log thrown from the woodpile, at `at` in the air, turning end over end as it flies, its cut ends pale. */
export function flyingLog(ctx: Ctx, at: Point, time: number) {
  const a = time / 160;
  const half = { x: Math.cos(a) * 3.6, y: Math.sin(a) * 1.8 };
  const from = { x: at.x - half.x, y: at.y - half.y };
  const to = { x: at.x + half.x, y: at.y + half.y };
  line(ctx, from, to, colors.cocoa, 3);
  line(ctx, { x: from.x, y: from.y - 0.6 }, { x: to.x, y: to.y - 0.6 }, colors.gingerbread, 1.1);
  blob(ctx, to.x, to.y, 1.4, 1.4, colors.cream);
  blob(ctx, to.x, to.y, 0.6, 0.6, colors.gingerbread);
}

/** Smoke curling up out of the vent all the time, thicker while the fire flares. */
export function smoke(ctx: Ctx, time: number, flare: number) {
  for (let k = 0; k < 8; k++) {
    const rise = (time / (5_200 + k * 470) + k * 0.31) % 1;
    const x = VENT.x + Math.sin(time / 1_700 + k) * 2 + rise * 9 + Math.sin(k * 2.2) * 2;
    const y = VENT.y - rise * 16;
    const r = 1.8 + rise * 5;
    blob(ctx, x, y, r, r * 0.75, colors.cloud, (0.18 + flare * 0.12) * Math.sin(Math.PI * rise));
  }
}

/** A little flicker of light on the underside of a hand-held stick, as a poke sends up a few sparks. */
export function pokeSparks(ctx: Ctx, tip: Point, jab: number) {
  if (jab < 0.6) return;
  for (let k = 0; k < 4; k++) {
    const up = (jab - 0.6) / 0.4;
    face(
      ctx,
      colors.gold,
      [
        { x: tip.x + (k - 1.5) * 1.2, y: tip.y - up * 4 - k },
        { x: tip.x + (k - 1.5) * 1.2 + 0.4, y: tip.y - up * 4 - k + 0.6 },
        { x: tip.x + (k - 1.5) * 1.2 - 0.4, y: tip.y - up * 4 - k + 0.6 },
      ],
      up,
    );
  }
}
