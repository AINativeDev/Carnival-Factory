/**
 * The churro maker in the hatch and the fryer beside them: an elf in a berry
 * tunic who keeps an eye on the pointer and flips churros out with their tongs,
 * and a pot of bubbling oil whose warm top lights the hatch.
 */
import { drum, type Point } from '../../../src/northpole/diorama';
import { theme } from '../../../src/northpole/theme';
import { front, HATCH } from './cart';
import type { Ctx } from './churro';
import { FRYER } from './flight';

const { colors } = theme;

/** Where eyes at (x, y) look, at most `reach` away, towards `target`, or ahead with none. */
export function lookAt(x: number, y: number, reach: number, target: Point | undefined): Point {
  if (!target) return { x: 0, y: 0 };
  const dx = target.x - x;
  const dy = target.y - y;
  const d = Math.hypot(dx, dy);
  if (d < 0.001) return { x: 0, y: 0 };
  const k = Math.min(reach, d) / d;
  return { x: dx * k, y: dy * k };
}

/** The pot of oil on the hatch's counter, bubbling, from whose top the churros fly. */
export function fryer(ctx: Ctx, time: number) {
  drum(ctx, FRYER.x, FRYER.y + 2.4, 2.6, 2.4, [colors.ink, colors.shadow], 2, 0, colors.lantern);
  ctx.fillStyle = colors.glow;
  for (let n = 0; n < 4; n++) {
    const phase = (time / 600 + n * 0.27) % 1;
    ctx.globalAlpha = 0.9 * (1 - phase);
    ctx.beginPath();
    ctx.arc(
      FRYER.x - 1.4 + n * 0.9,
      FRYER.y + 0.2 - phase * 0.4,
      0.25 + phase * 0.3,
      0,
      Math.PI * 2,
    );
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/** The counter along the foot of the hatch, a snow-white ledge in front of the elf. */
export function counter(ctx: Ctx) {
  const a = front(HATCH.u0 - 0.6, HATCH.v0);
  const b = front(HATCH.u1 + 0.6, HATCH.v0);
  ctx.fillStyle = colors.cream;
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.lineTo(b.x, b.y + 1.2);
  ctx.lineTo(a.x, a.y + 1.2);
  ctx.closePath();
  ctx.fill();
}

/**
 * The elf in the hatch, from the waist up behind the counter: they bob as
 * they work, their eyes follow `pointer`, and their tongs flip up every so often.
 */
export function elf(ctx: Ctx, time: number, pointer: Point | undefined) {
  const base = front((HATCH.u0 + HATCH.u1) / 2 + 1.5, HATCH.v0);
  const bob = Math.sin(time / 500) * 0.3;
  const x = base.x;
  const y = base.y - 0.5 + bob;
  // The tunic and its belt.
  ctx.fillStyle = colors.berry;
  ctx.beginPath();
  ctx.roundRect(x - 2.4, y - 4.6, 4.8, 4.8, 1.4);
  ctx.fill();
  ctx.fillStyle = colors.cocoa;
  ctx.fillRect(x - 2.4, y - 1.6, 4.8, 0.7);
  // The arm with the tongs, swinging up towards the fryer and back.
  const swing = Math.max(0, Math.sin(time / 420)) * 0.9;
  ctx.save();
  ctx.translate(x - 2, y - 3.6);
  ctx.rotate(-0.3 + swing);
  ctx.fillStyle = colors.berry;
  ctx.fillRect(-3.4, -0.6, 3.4, 1.3);
  ctx.fillStyle = colors.slabShade;
  ctx.fillRect(-6, -0.35, 2.8, 0.35);
  ctx.fillRect(-6, 0.3, 2.8, 0.35);
  ctx.restore();
  // The head, lit from the left, with pointed ears.
  const head = { x, y: y - 6.6 };
  ctx.fillStyle = colors.horizon;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(head.x + side * 1.6, head.y - 0.4);
    ctx.lineTo(head.x + side * 3, head.y - 1.4);
    ctx.lineTo(head.x + side * 1.7, head.y + 0.8);
    ctx.fill();
  }
  ctx.fillStyle = colors.cream;
  ctx.beginPath();
  ctx.arc(head.x, head.y, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = colors.horizon;
  ctx.globalAlpha = 0.7;
  ctx.beginPath();
  ctx.arc(head.x + 0.4, head.y + 0.3, 1.7, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  const eye = lookAt(head.x, head.y, 0.45, pointer);
  ctx.fillStyle = colors.ink;
  for (const side of [-0.7, 0.7])
    ctx.fillRect(head.x + side + eye.x - 0.25, head.y - 0.3 + eye.y, 0.5, 0.6);
  ctx.fillStyle = colors.berry;
  ctx.fillRect(head.x - 0.5, head.y + 1, 1, 0.3);
  // The hat, its tip flopping with the bob, and its pompom.
  ctx.fillStyle = colors.pine;
  ctx.beginPath();
  ctx.moveTo(head.x - 2.2, head.y - 1);
  ctx.lineTo(head.x + 2.2, head.y - 1);
  ctx.lineTo(head.x + 3 + bob * 2, head.y - 5);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = colors.snow;
  ctx.fillRect(head.x - 2.3, head.y - 1.6, 4.6, 1);
  ctx.beginPath();
  ctx.arc(head.x + 3 + bob * 2, head.y - 5, 0.8, 0, Math.PI * 2);
  ctx.fill();
}
