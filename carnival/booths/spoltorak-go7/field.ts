/**
 * The wheat field on the slab at golden dusk: ripe stalks swaying in the wind
 * for the harvest, the stubble the bundles are tied on, and spring, when the
 * grain falls into dark soil, sprouts green and ripens back to gold. The
 * stalks lean towards the pointer, as if the wind followed it.
 */
import { glow, iso, type Point } from '../../../src/northpole/diorama';
import { theme } from '../../../src/northpole/theme';
import { face } from './outline';

const { colors } = theme;

/** How the field looks this frame. */
export interface Field {
  /** How tall the stalks have grown, from 0 (bare soil) to 1. */
  height: number;
  /** How ripe they are, from 0 (green) to 1 (gold). */
  ripe: number;
  /** Whether the middle is cut, where the didukh is made. */
  cut: boolean;
}

/** The field's tufts, one every few steps across the slab, back to front. */
export function tufts(): Point[] {
  const all: Point[] = [];
  for (let gx = -20; gx <= 20; gx += 4)
    for (let gy = -20; gy <= 20; gy += 4) all.push({ x: gx + ((gy * 7) % 3), y: gy });
  return all.sort((a, b) => a.x + a.y - (b.x + b.y));
}

/** Whether a tuft stands in the middle, where the field is cut for the didukh. */
export function inClearing(tuft: Point): boolean {
  return Math.abs(tuft.x) + Math.abs(tuft.y) < 17;
}

/**
 * How far, in units, a stalk standing at `at` on screen bends at `time`: a
 * slow wind rolling across the field, and a lean towards the pointer near it.
 */
export function bend(at: Point, time: number, pointer: Point | undefined): number {
  const wind = Math.sin(time / 1100 + at.x / 9) * 1.2 + Math.sin(time / 470 + at.y / 5) * 0.3;
  if (!pointer) return wind;
  const dx = pointer.x - at.x;
  const near = Math.max(0, 1 - Math.hypot(dx, pointer.y - at.y) / 18);
  return wind + dx * 0.3 * near;
}

/** The slab's top and sides as tilled earth, so the field sits on its own soil. */
function soil(ctx: CanvasRenderingContext2D, field: Field) {
  const back = iso(-22, -22);
  const right = iso(22, -22);
  const front = iso(22, 22);
  const left = iso(-22, 22);
  const ripe = field.height > 0.6 && !field.cut;
  face(ctx, [back, right, front, left], ripe ? colors.gingerbread : colors.cocoa);
  const below = (p: Point) => ({ x: p.x, y: p.y + 6 });
  face(ctx, [left, front, below(front), below(left)], colors.wood);
  face(ctx, [front, right, below(right), below(front)], colors.cocoa);
}

/** One tuft of three stalks standing on `at`, `tall` units high, bending `lean` at the top. */
function tuft(
  ctx: CanvasRenderingContext2D,
  at: Point,
  tall: number,
  lean: number,
  colour: string,
) {
  ctx.strokeStyle = colour;
  ctx.fillStyle = colour;
  ctx.lineWidth = 0.35;
  for (const dx of [-0.8, 0, 0.8]) {
    const tip = { x: at.x + dx * 1.4 + lean, y: at.y - tall + Math.abs(dx) };
    ctx.beginPath();
    ctx.moveTo(at.x + dx, at.y);
    ctx.quadraticCurveTo(at.x + dx, at.y - tall / 2, tip.x, tip.y);
    ctx.stroke();
    if (tall > 3) {
      ctx.beginPath();
      ctx.ellipse(tip.x, tip.y - 1, 0.55, 1.4, lean * 0.08, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

/** The field, each tuft swaying and leaning to the pointer, the cut ones as short stubble. */
export function field(
  ctx: CanvasRenderingContext2D,
  state: Field,
  time: number,
  pointer: Point | undefined,
) {
  soil(ctx, state);
  glow(ctx, 22, 50, 26, 0.7);
  for (const spot of tufts()) {
    const at = iso(spot.x, spot.y);
    const stubble = state.cut && inClearing(spot);
    const tall = stubble ? 1.2 : 9 * state.height;
    if (tall < 0.3) continue;
    const lean = stubble ? 0 : bend(at, time, pointer) * state.height;
    tuft(ctx, at, tall, lean, colors.pine);
    if (state.ripe > 0) {
      ctx.globalAlpha = state.ripe;
      tuft(ctx, at, tall, lean, (spot.x + spot.y) % 8 ? colors.gold : colors.glow);
      ctx.globalAlpha = 1;
    }
  }
}

/**
 * The tall sheaf in the middle of the field, `scale` times a tuft's size: the
 * last sheaf of the harvest, bound with red thread when `tied`, or next
 * year's wheat growing in spring.
 */
export function bigSheaf(
  ctx: CanvasRenderingContext2D,
  state: Field,
  tied: boolean,
  time: number,
  pointer: Point | undefined,
) {
  const tall = 9 * state.height;
  if (tall < 0.3) return;
  const foot = iso(0, 0);
  const lean = bend(foot, time, pointer) * 0.4;
  ctx.save();
  ctx.translate(foot.x, foot.y + 2);
  ctx.scale(2.6, 2.6);
  for (const dx of [-1.2, 1.2, 0]) {
    const at = { x: dx, y: Math.abs(dx) * -0.3 };
    // Its shaded right side, turned from the light.
    tuft(ctx, { x: at.x + 0.45, y: at.y }, tall, lean, colors.cocoa);
    tuft(ctx, at, tall, lean, colors.pine);
    ctx.globalAlpha = state.ripe;
    tuft(ctx, at, tall, lean, dx ? colors.gold : colors.glow);
    ctx.globalAlpha = 1;
  }
  if (tied) {
    ctx.fillStyle = colors.berry;
    ctx.fillRect(-1.9, -3.4, 3.8, 0.7);
  }
  ctx.restore();
}

/** Spring's falling grain, `p` of the way through spring: golden seeds drifting down onto the soil. */
export function sowing(ctx: CanvasRenderingContext2D, p: number) {
  if (p >= 0.3) return;
  ctx.fillStyle = colors.gold;
  const spots = tufts();
  for (let n = 0; n < 24; n++) {
    const spot = spots.at((n * 5) % spots.length);
    if (!spot) continue;
    const at = iso(spot.x, spot.y);
    const fall = Math.min(1, (p / 0.3) * 1.4 - (n % 6) * 0.07);
    if (fall <= 0) continue;
    ctx.beginPath();
    ctx.ellipse(at.x, at.y - (1 - fall) * 30, 0.5, 0.8, 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** How spring stands `p` of the way through: the sprouts' height, then their ripening to gold. */
export function springField(p: number): Field {
  const clamp = (v: number) => Math.min(1, Math.max(0, v));
  return { height: clamp((p - 0.2) / 0.45), ripe: clamp((p - 0.6) / 0.35), cut: false };
}
