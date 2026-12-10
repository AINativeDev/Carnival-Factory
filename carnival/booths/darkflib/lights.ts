/**
 * The festoon lights strung round the edge of the pitch on poles: warm bulbs
 * on sagging strings, each fading slowly up and down at a pace of its own,
 * and in disco mode a slow chase of colours round the strings with coloured
 * pools sweeping over the snow. Nothing blinks: every change is a fade.
 */
import { glow, iso, type Point } from '../../../src/northpole/diorama';
import { theme } from '../../../src/northpole/theme';
import { blob, type Ctx, line } from './brushes';

const { colors } = theme;

/** How high the strings hang on their poles. */
const POLE = 12;
/** The poles round the slab's edge, back half first, as ground spots. */
const BACK: readonly (readonly [number, number])[] = [
  [-22, 22],
  [-22, 0],
  [-22, -22],
  [0, -22],
  [22, -22],
];
const FRONT: readonly (readonly [number, number])[] = [
  [-22, 22],
  [0, 22],
  [22, 22],
  [22, 0],
  [22, -22],
];
/** The bulbs between two poles. */
const BULBS = 7;
/** The disco's colours, chasing round. */
const DISCO = [colors.berry, colors.gold, colors.mint, colors.violet, colors.ice] as const;

/** How bright bulb `n` is at `time`: a slow fade at a pace and phase of its own, never a blink. */
export function fade(time: number, n: number): number {
  const period = 3_000 + ((n * 977) % 3_000);
  return 0.35 + 0.65 * (0.5 + 0.5 * Math.sin((time / period) * Math.PI * 2 + n * 2.4));
}

/** The disco colour bulb `n` shows at `time`, and how far it has faded into the next one, so the chase glides. */
export function chase(time: number, n: number): { from: string; to: string; mix: number } {
  const step = time / 650 - n * 0.5;
  const k = Math.floor(step);
  const at = (i: number) =>
    DISCO[((i % DISCO.length) + DISCO.length) % DISCO.length] ?? colors.gold;
  return { from: at(k), to: at(k + 1), mix: step - k };
}

/** The bulbs along one string from pole to pole, sagging in the middle. */
function string(
  ctx: Ctx,
  poles: readonly (readonly [number, number])[],
  first: number,
  time: number,
  disco: number,
) {
  let n = first;
  for (let k = 0; k + 1 < poles.length; k++) {
    const [ax, ay] = poles[k] ?? [0, 0];
    const [bx, by] = poles[k + 1] ?? [0, 0];
    const a = iso(ax, ay, POLE);
    const b = iso(bx, by, POLE);
    const at = (t: number): Point => ({
      x: a.x + (b.x - a.x) * t,
      y: a.y + (b.y - a.y) * t + Math.sin(t * Math.PI) * 3.5,
    });
    ctx.strokeStyle = colors.ink;
    ctx.lineWidth = 0.3;
    ctx.globalAlpha = 0.6;
    ctx.beginPath();
    for (let s = 0; s <= 10; s++) {
      const p = at(s / 10);
      if (s) ctx.lineTo(p.x, p.y);
      else ctx.moveTo(p.x, p.y);
    }
    ctx.stroke();
    ctx.globalAlpha = 1;
    for (let s = 1; s <= BULBS; s++, n++)
      bulb(ctx, at(s / (BULBS + 1)), fade(time, n), chase(time, n), disco);
  }
}

/** One bulb: warm and fading on its own, crossing over into the disco's chase as `disco` rises. */
function bulb(ctx: Ctx, p: Point, bright: number, colour: ReturnType<typeof chase>, disco: number) {
  const warm = 1 - disco;
  blob(ctx, p.x, p.y, 1.7, 1.7, colors.glow, 0.25 * bright * warm + 0.3 * disco);
  blob(ctx, p.x, p.y, 0.75, 0.85, colors.lantern, (0.4 + 0.6 * bright) * warm);
  blob(ctx, p.x, p.y, 0.75, 0.85, colour.from, disco * (1 - colour.mix));
  blob(ctx, p.x, p.y, 0.75, 0.85, colour.to, disco * colour.mix);
}

/** The poles the strings hang from, at `spots` round the edge. */
function poles(ctx: Ctx, spots: readonly (readonly [number, number])[]) {
  for (const [gx, gy] of spots) line(ctx, iso(gx, gy), iso(gx, gy, POLE + 0.5), colors.cocoa, 0.8);
}

/** The strings along the back of the pitch, behind everything else. */
export function backLights(ctx: Ctx, time: number, disco: number) {
  poles(ctx, BACK);
  string(ctx, BACK, 0, time, disco);
}

/** The strings along the front of the pitch, in front of everything, and the disco's pools sweeping the snow. */
export function frontLights(ctx: Ctx, time: number, disco: number) {
  if (disco > 0) {
    for (let k = 0; k < 3; k++) {
      const a = time / 1_400 + (k * Math.PI * 2) / 3;
      const pool = iso(Math.cos(a) * 14, Math.sin(a) * 14);
      blob(ctx, pool.x, pool.y, 8, 4, DISCO[k] ?? colors.gold, 0.35 * disco);
    }
    glow(ctx, 50, 60, 30, 0.4 * disco);
  }
  poles(ctx, FRONT);
  string(ctx, FRONT, BACK.length * BULBS, time, disco);
}

/** The mirror ball that drops from the roof's left eave while the disco plays, turning and glinting slowly. */
export function discoBall(ctx: Ctx, time: number, disco: number) {
  if (disco <= 0) return;
  const top = { x: 30, y: 40 };
  const ball = { x: top.x, y: top.y + 7 * disco };
  line(ctx, top, ball, colors.ink, 0.3);
  blob(ctx, ball.x, ball.y + 2, 2.4, 2.4, colors.slab, disco);
  for (let k = 0; k < 6; k++) {
    const a = time / 700 + k * 1.05;
    const x = ball.x + Math.cos(a) * 1.6;
    if (Math.sin(a) < 0) continue;
    blob(
      ctx,
      x,
      ball.y + 1.2 + (k % 3) * 0.9,
      0.45,
      0.4,
      DISCO[k % DISCO.length] ?? colors.snow,
      disco,
    );
  }
  blob(ctx, ball.x - 0.8, ball.y + 1.2, 0.6, 0.5, colors.snowLit, disco);
}
