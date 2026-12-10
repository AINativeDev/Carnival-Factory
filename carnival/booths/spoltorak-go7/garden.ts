/**
 * After the holidays: the didukh stands out in the snowy garden by a woven
 * wattle fence, and tits and bullfinches come to peck its grain. Each tap
 * calls one more bird, which flies in from the upper right. A bird hops when
 * the pointer comes close.
 */
import { iso, pine, type Point } from '../../../src/northpole/diorama';
import { theme } from '../../../src/northpole/theme';

const { colors } = theme;

/** The two kinds of bird that come for the grain. */
export type Bird = 'tit' | 'bullfinch';

/** Where each bird pecks, in the order they come: all round the didukh's foot. */
export const PERCHES: readonly Point[] = [
  { x: 37, y: 79 },
  { x: 63, y: 80 },
  { x: 27, y: 72 },
  { x: 73, y: 71 },
  { x: 47, y: 84 },
  { x: 58, y: 73 },
];

/** How long a called bird takes to fly in, in ms. */
export const FLY_MS = 700;

/** Birds in the garden after `taps` taps: two come by themselves, one more for each tap. */
export function birdCount(taps: number): number {
  return Math.min(PERCHES.length, 2 + taps);
}

/** Which kind bird `n` is: tits and bullfinches in turn. */
export const birdKind = (n: number): Bird => (n % 2 ? 'bullfinch' : 'tit');

/** Where bird `n` is: on its perch, or flying in `since` ms after it was called. */
export function birdAt(n: number, since: number | null): Point {
  const perch = PERCHES[n] ?? { x: 50, y: 72 };
  if (since === null || since >= FLY_MS) return perch;
  const p = Math.max(0, since / FLY_MS);
  const ease = 1 - (1 - p) * (1 - p);
  return {
    x: 104 + (perch.x - 104) * ease,
    y: 14 + (perch.y - 14) * ease - Math.sin(p * Math.PI) * 8,
  };
}

/** The wattle fence along the back of the garden: stakes with willow woven between them. */
export function fence(ctx: CanvasRenderingContext2D) {
  for (let gx = -20; gx <= 20; gx += 4) {
    const foot = iso(gx, -20);
    ctx.fillStyle = colors.wood;
    ctx.fillRect(foot.x - 0.5, foot.y - 10, 1, 10);
  }
  ctx.lineWidth = 0.9;
  for (let row = 0; row < 4; row++) {
    ctx.strokeStyle = row % 2 ? colors.cocoa : colors.gingerbread;
    ctx.beginPath();
    for (let gx = -20; gx <= 20; gx += 2) {
      const p = iso(gx, -20, 2 + row * 2 + ((gx / 2 + row) % 2 ? 0.5 : -0.5));
      if (gx === -20) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    }
    ctx.stroke();
  }
  ctx.fillStyle = colors.snowLit;
  for (let gx = -20; gx <= 20; gx += 4) {
    const top = iso(gx, -20, 10);
    ctx.beginPath();
    ctx.ellipse(top.x, top.y, 1, 0.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  pine(ctx, 14, 58, 18);
  pine(ctx, 88, 60, 14);
}

/** Grain scattered on the snow round the didukh's foot. */
export function grain(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = colors.gold;
  for (let n = 0; n < 26; n++) {
    const a = n * 2.4;
    const r = 4 + ((n * 7) % 13);
    ctx.beginPath();
    ctx.ellipse(
      50 + Math.cos(a) * r * 1.6,
      71 + Math.sin(a) * r * 0.55,
      0.45,
      0.3,
      a,
      0,
      Math.PI * 2,
    );
    ctx.fill();
  }
}

/** A bird at `at`, `peck` from 0 (head up) to 1 (head down), facing right or left. */
export function bird(
  ctx: CanvasRenderingContext2D,
  at: Point,
  kind: Bird,
  peck: number,
  facing: 1 | -1,
) {
  ctx.save();
  ctx.translate(at.x, at.y);
  ctx.scale(facing * 1.6, 1.6);
  ctx.fillStyle = colors.shadow;
  ctx.globalAlpha = 0.25;
  ctx.beginPath();
  ctx.ellipse(0.4, 0.2, 2.2, 0.6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = colors.ink;
  ctx.beginPath();
  ctx.moveTo(-1.6, -1.6);
  ctx.lineTo(-3.6, -2.6);
  ctx.lineTo(-3.4, -1.2);
  ctx.fill();
  ctx.fillStyle = kind === 'tit' ? colors.pine : colors.mountainFar;
  ctx.beginPath();
  ctx.ellipse(0, -1.8, 2.2, 1.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = kind === 'tit' ? colors.gold : colors.berry;
  ctx.beginPath();
  ctx.ellipse(0.5, -1.3, 1.6, 1.1, 0, 0, Math.PI * 2);
  ctx.fill();
  const head = { x: 1.7 + peck * 0.6, y: -3 + peck * 2 };
  ctx.fillStyle = colors.ink;
  ctx.beginPath();
  ctx.arc(head.x, head.y, 1.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = kind === 'tit' ? colors.snow : colors.ink;
  ctx.beginPath();
  ctx.arc(head.x + 0.2, head.y + 0.3, 0.55, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = colors.cream;
  ctx.beginPath();
  ctx.arc(head.x + 0.4, head.y - 0.3, 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = colors.ink;
  ctx.beginPath();
  ctx.moveTo(head.x + 1, head.y - 0.2);
  ctx.lineTo(head.x + 1.9, head.y + 0.2);
  ctx.lineTo(head.x + 1, head.y + 0.4);
  ctx.fill();
  ctx.restore();
}

/** Every bird in the garden, pecking in its own rhythm, the newest flying in, each hopping near the pointer. */
export function birds(
  ctx: CanvasRenderingContext2D,
  taps: number,
  newest: number | null,
  time: number,
  pointer: Point | undefined,
) {
  const count = birdCount(taps);
  for (let n = 0; n < count; n++) {
    const flying = n === count - 1 && taps > 0 ? newest : null;
    const at = birdAt(n, flying);
    const near = pointer && Math.hypot(pointer.x - at.x, pointer.y - at.y) < 10;
    const hop = near ? Math.abs(Math.sin(time / 160 + n)) * 2 : 0;
    const peck = Math.max(0, Math.sin(time / 260 + n * 1.7)) ** 3;
    bird(ctx, { x: at.x, y: at.y - hop }, birdKind(n), near ? 0 : peck, at.x < 50 ? 1 : -1);
  }
}
