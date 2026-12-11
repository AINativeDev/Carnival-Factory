/**
 * The harbour's water on the snow slab: dark water with slow ripples, ice
 * floes drifting at the front, glowing buoys, and the light that plays on it,
 * the great beam and a flare.
 */
import { box, glow, iso } from '../../../src/northpole/diorama';
import { theme } from '../../../src/northpole/theme';
import { BEAM_HALF, BEAM_REACH, FLARE, type Flare, LAMP } from './harbour';
import { alongBeam, groundOf, laneAt } from './lanes';

const { colors } = theme;

/** How far the water reaches each way on the slab, inside its snowy rim. */
const WATER = 19;

/** The floes along the front, where the lanes end, with their aim from the lamp, width and depth. */
const FLOES = (
  [
    [0.66, 3, 2.5],
    [0.82, 4, 3],
    [0.98, 3, 2.5],
    [1.12, 4.5, 3],
    [1.28, 2.5, 2.5],
  ] as const
).map(([aim, w, d]) => {
  const front = groundOf(alongBeam(aim, laneAt(aim).far + 2));
  return [front.gx - w / 2, front.gy - d / 2, w, d] as const;
});

/** The buoys, in ground units. */
const BUOYS: readonly (readonly [gx: number, gy: number])[] = [
  [-6, 2],
  [4, -8],
  [6, 6],
];

/** The water inside the snowy rim, with slow ripples running across it. */
export function water(ctx: CanvasRenderingContext2D, time: number) {
  const r = WATER;
  const deep = ctx.createLinearGradient(0, iso(-r, -r).y, 0, iso(r, r).y);
  deep.addColorStop(0, colors.night);
  deep.addColorStop(1, colors.surface);
  ctx.fillStyle = deep;
  ctx.beginPath();
  for (const [gx, gy] of [
    [-r, -r],
    [r, -r],
    [r, r],
    [-r, r],
  ] as const) {
    const p = iso(gx, gy);
    ctx.lineTo(p.x, p.y);
  }
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = colors.ice;
  ctx.lineWidth = 0.35;
  for (let n = 0; n < 14; n++) {
    const gx = -15 + ((n * 7.3) % 30);
    const gy = -15 + ((n * 11.9 + time / 900) % 30);
    const p = iso(gx, gy);
    ctx.globalAlpha = 0.22 * Math.sin(((gy + 15) / 30) * Math.PI);
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, 2.2, 0.6, 0, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

/** The ice floes, each bobbing and drifting a little on its own loop. */
export function floes(ctx: CanvasRenderingContext2D, time: number) {
  FLOES.forEach(([gx, gy, w, d], n) => {
    const drift = 0.8 * Math.sin(time / 2_100 + n * 2);
    const bob = 0.2 * Math.sin(time / 800 + n);
    box(ctx, gx + drift, gy - drift / 2, w, d, 1, colors.snow, colors.ice, colors.snowShade, bob);
  });
}

/** The buoys, red and white, each with a lamp that glows and dims slowly. */
export function buoys(ctx: CanvasRenderingContext2D, time: number) {
  BUOYS.forEach(([gx, gy], n) => {
    const p = iso(gx, gy, 0.3 * Math.sin(time / 700 + n));
    const lamp = 0.6 + 0.4 * Math.sin(time / 1_300 + n * 2.1);
    glow(ctx, p.x, p.y - 3.4, 3.5, lamp);
    ctx.fillStyle = colors.berry;
    ctx.fillRect(p.x - 0.9, p.y - 2.4, 1.8, 2.2);
    ctx.fillStyle = colors.snow;
    ctx.fillRect(p.x - 0.9, p.y - 1.6, 1.8, 0.7);
    ctx.fillStyle = colors.gold;
    ctx.globalAlpha = lamp;
    ctx.beginPath();
    ctx.arc(p.x, p.y - 3.2, 0.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  });
}

/** A wedge of light from the lamp at `aim`, `half` wide, reaching `reach`. */
function wedge(ctx: CanvasRenderingContext2D, aim: number, half: number, reach: number) {
  ctx.beginPath();
  ctx.moveTo(LAMP.x, LAMP.y);
  ctx.arc(LAMP.x, LAMP.y, reach, aim - half, aim + half);
  ctx.closePath();
  ctx.fill();
}

/** The great lamp's warm beam across the water, brightest at its heart, falling no further than the slab. */
export function beam(ctx: CanvasRenderingContext2D, aim: number) {
  ctx.save();
  const r = WATER + 3;
  ctx.beginPath();
  ctx.rect(0, 0, 100, iso(-r, -r).y);
  for (const [gx, gy] of [
    [-r, -r],
    [r, -r],
    [r, r],
    [-r, r],
  ] as const) {
    const p = iso(gx, gy);
    ctx.lineTo(p.x, p.y);
  }
  ctx.closePath();
  ctx.clip();
  ctx.fillStyle = colors.lantern;
  ctx.globalAlpha = 0.2;
  wedge(ctx, aim, BEAM_HALF, BEAM_REACH);
  ctx.fillStyle = colors.glow;
  ctx.globalAlpha = 0.16;
  wedge(ctx, aim, BEAM_HALF * 0.45, BEAM_REACH * 0.92);
  ctx.globalAlpha = 1;
  ctx.restore();
  glow(ctx, LAMP.x, LAMP.y, 9);
}

/** A slow gold flare hanging over the water, fading as it burns out. */
export function flare(ctx: CanvasRenderingContext2D, lit: Flare | null, clock: number) {
  if (!lit) return;
  const age = (clock - lit.at) / FLARE.life;
  if (age >= 1) return;
  const fade = 1 - age;
  const y = lit.y - 4 * age;
  glow(ctx, lit.x, y, FLARE.radius * (0.6 + 0.4 * Math.min(1, age * 4)), fade * 1.4);
  ctx.fillStyle = colors.gold;
  ctx.globalAlpha = fade;
  ctx.beginPath();
  ctx.arc(lit.x, y, 1.2, 0, Math.PI * 2);
  ctx.fill();
  for (let n = 0; n < 6; n++) {
    const turn = (n / 6) * Math.PI * 2 + age * 2;
    const out = 2 + age * 6;
    ctx.fillRect(lit.x + Math.cos(turn) * out, y + Math.sin(turn) * out * 0.6, 0.5, 0.5);
  }
  ctx.globalAlpha = 1;
}
