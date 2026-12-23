/**
 * The first customer in the queue: a penguin in a mint scarf waiting on the
 * snow in front of the hatch, bobbing on its feet, looking at the pointer,
 * and hopping with joy for a moment whenever a churro is caught.
 */
import { type Point, shadow } from '../../../src/northpole/diorama';
import { theme } from '../../../src/northpole/theme';
import type { Ctx } from './churro';
import { lookAt } from './vendor';

const { colors } = theme;

/** Where the penguin stands on the snow, in the drawing's 100 units. */
const PENGUIN: Point = { x: 27, y: 79 };

/** How long a happy hop lasts, in ms. */
export const HOP = 500;

/** How high the penguin is off the ground `since` ms after a catch: one quick hop, then still. */
export function hopHeight(since: number | undefined): number {
  if (since === undefined || since < 0 || since >= HOP) return 0;
  return Math.sin((since / HOP) * Math.PI) * 3;
}

/** The penguin, `hop` off the ground, with its head turned towards `pointer`. */
export function penguin(ctx: Ctx, time: number, pointer: Point | undefined, hop: number) {
  const { x } = PENGUIN;
  shadow(ctx, x, PENGUIN.y, 8 - hop);
  const sway = Math.sin(time / 650) * 0.06;
  ctx.save();
  ctx.translate(x, PENGUIN.y - hop);
  ctx.rotate(sway);
  ctx.fillStyle = colors.gold;
  for (const side of [-1.4, 1.4]) {
    ctx.beginPath();
    ctx.ellipse(side, -0.2, 1.4, 0.6, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = colors.ink;
  ctx.beginPath();
  ctx.ellipse(0, -5, 3.6, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Flippers, the left one lifted in a little wave.
  const wave = Math.sin(time / 300) * 0.25;
  for (const [side, turn] of [
    [-1, -0.4 - wave],
    [1, 0.3],
  ] as const) {
    ctx.save();
    ctx.translate(side * 3.2, -6);
    ctx.rotate(turn);
    ctx.beginPath();
    ctx.ellipse(0, 1.8, 0.9, 2.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = colors.snowLit;
  ctx.beginPath();
  ctx.ellipse(-0.2, -4.2, 2.4, 3.8, 0, 0, Math.PI * 2);
  ctx.fill();
  // The head, turned towards the pointer.
  const look = lookAt(x, PENGUIN.y - 11, 0.8, pointer);
  ctx.fillStyle = colors.ink;
  ctx.beginPath();
  ctx.arc(look.x * 0.6, -10.5, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = colors.snowLit;
  for (const side of [-1.1, 1.1]) {
    ctx.beginPath();
    ctx.arc(side + look.x, -11 + look.y * 0.5, 0.75, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = colors.ink;
  for (const side of [-1.1, 1.1])
    ctx.fillRect(side + look.x * 1.2 - 0.25, -11.2 + look.y * 0.6, 0.5, 0.5);
  ctx.fillStyle = colors.gold;
  ctx.beginPath();
  ctx.moveTo(look.x - 0.8, -9.8);
  ctx.lineTo(look.x + 0.8, -9.8);
  ctx.lineTo(look.x * 1.5, -8.6);
  ctx.closePath();
  ctx.fill();
  // The scarf, its tail fluttering.
  ctx.fillStyle = colors.mint;
  ctx.fillRect(-3, -8.4, 6, 1.3);
  ctx.save();
  ctx.translate(2, -7.6);
  ctx.rotate(0.5 + Math.sin(time / 400) * 0.15);
  ctx.fillRect(0, 0, 1.2, 3.4);
  ctx.restore();
  ctx.restore();
}
