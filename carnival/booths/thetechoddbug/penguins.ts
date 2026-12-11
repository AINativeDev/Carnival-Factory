/**
 * The penguins in scarves and their tin bathtubs: paddling along, cheering
 * with their lanterns glowing warmer while the light is on them, the ring of
 * light that fills as they spot the dock, and a lost bathtub drifting back
 * out to sea.
 */
import type { Point } from '../../../src/northpole/diorama';
import { glow, shadow } from '../../../src/northpole/diorama';
import { theme } from '../../../src/northpole/theme';
import { type Boat, sailedIn, SPOT_TIME } from './boats';
import type { Bump } from './game';

const { colors } = theme;

/** The scarves the penguins wear, in turn. */
const SCARVES = [colors.berry, colors.mint, colors.violet, colors.gold] as const;

/** Penguin `n`'s scarf. */
export function scarfOf(n: number): string {
  return SCARVES[n % SCARVES.length] ?? colors.berry;
}

/** A penguin standing at (x, y), `scale` big, in its scarf, flippers up while it `cheers`. */
export function penguin(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  scarf: string,
  cheers: boolean,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = colors.ink;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(side * 1.5, cheers ? -4.2 : -2.2, 0.5, 1.3, side * (cheers ? -0.6 : 0.3), 0, 7);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.ellipse(0, -2.4, 1.5, 2.4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = colors.snow;
  ctx.beginPath();
  ctx.ellipse(-0.25, -2, 0.95, 1.7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = scarf;
  ctx.fillRect(-1.3, -3.6, 2.6, 0.7);
  ctx.fillRect(0.6, -3.4, 0.6, 1.6);
  ctx.fillStyle = colors.gold;
  ctx.beginPath();
  ctx.moveTo(-0.6, -4.3);
  ctx.lineTo(-1.8, -4);
  ctx.lineTo(-0.6, -3.8);
  ctx.fill();
  ctx.fillStyle = colors.snow;
  ctx.fillRect(-0.8, -4.9, 0.45, 0.45);
  ctx.restore();
}

/**
 * A bathtub on the water at `at`, its penguin paddling, lit or not, with the
 * light it has had so far: small and far off while it sails in at `clock`.
 */
export function bathtub(
  ctx: CanvasRenderingContext2D,
  boat: Boat,
  at: Point,
  lit: boolean,
  clock: number,
  time: number,
) {
  const near = 1.35 * (0.45 + 0.55 * sailedIn(boat, clock));
  ctx.save();
  ctx.translate(at.x, at.y);
  ctx.scale(near, near);
  const x = 0;
  const y = 0;
  const bob = 0.35 * Math.sin(time / 420 + boat.seed);
  shadow(ctx, x, y + 0.8, 6);
  // The lantern on its pole at the back, warmer in the light.
  ctx.fillStyle = colors.ink;
  ctx.fillRect(x + 2.1, y - 6.5 + bob, 0.3, 5);
  glow(ctx, x + 2.25, y - 6.8 + bob, lit ? 4.5 : 2.6, lit ? 1.3 : 0.7);
  ctx.fillStyle = lit ? colors.glow : colors.lantern;
  ctx.fillRect(x + 1.7, y - 7.6 + bob, 1.1, 1.3);
  penguin(ctx, x - 0.3, y - 1.1 + bob - (lit ? 0.5 : 0), 0.85, scarfOf(boat.seed), lit);
  // The paddle, dipping in turn.
  const stroke = Math.sin(time / (boat.turned ? 180 : 320) + boat.seed);
  ctx.strokeStyle = colors.wood;
  ctx.lineWidth = 0.4;
  ctx.beginPath();
  ctx.moveTo(x - 1.5 + stroke, y - 3 + bob);
  ctx.lineTo(x - 3 - stroke, y + 0.6 + bob);
  ctx.stroke();
  // The tin tub: its rim, its lit side and its shaded side.
  ctx.fillStyle = colors.slab;
  ctx.beginPath();
  ctx.ellipse(x, y - 0.6 + bob, 3, 1.3, 0, 0, Math.PI);
  ctx.lineTo(x - 3, y - 1.6 + bob);
  ctx.lineTo(x + 3, y - 1.6 + bob);
  ctx.fill();
  ctx.fillStyle = colors.slabShade;
  ctx.fillRect(x + 0.8, y - 1.6 + bob, 2.2, 1.2);
  ctx.fillStyle = colors.snow;
  ctx.fillRect(x - 3.1, y - 1.9 + bob, 6.2, 0.45);
  ring(ctx, boat, x, y - 9.3 + bob);
  ctx.restore();
}

/** The ring of light over a bathtub that fills as its penguin spots the dock. */
function ring(ctx: CanvasRenderingContext2D, boat: Boat, x: number, y: number) {
  if (boat.turned || boat.light <= 0) return;
  ctx.strokeStyle = colors.gold;
  ctx.lineWidth = 0.6;
  ctx.beginPath();
  ctx.arc(x, y, 1.3, -Math.PI / 2, -Math.PI / 2 + (boat.light / SPOT_TIME) * Math.PI * 2);
  ctx.stroke();
}

/** A lost bathtub drifting back out to sea after its bump, fading as it goes. */
export function drifting(ctx: CanvasRenderingContext2D, bump: Bump, clock: number) {
  const age = (clock - bump.at) / 2_400;
  if (age < 0 || age >= 1) return;
  ctx.globalAlpha = 1 - age;
  ctx.strokeStyle = colors.ice;
  ctx.lineWidth = 0.4;
  ctx.beginPath();
  ctx.ellipse(bump.x, bump.y, 2 + age * 6, 0.8 + age * 2.4, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = colors.slab;
  ctx.beginPath();
  ctx.ellipse(bump.x - age * 3, bump.y - age * 7, 2.6, 1.1, 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}
