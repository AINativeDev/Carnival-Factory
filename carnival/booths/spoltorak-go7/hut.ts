/**
 * Holy Evening inside the hut: log walls, a window onto the falling snow, the
 * didukh in the pokuttia (the honoured corner), and a candle on the
 * embroidered tablecloth. Tapping the sky lights the first star in the
 * window, and a few soft lights, the family spirit, drift from it into the
 * sheaf, which then glows warmly from within. Calm and cozy, nothing scary.
 */
import { box, glow, type Point } from '../../../src/northpole/diorama';
import { theme } from '../../../src/northpole/theme';
import { face, outline } from './outline';
import { SPIRIT_MS } from './story';

const { colors } = theme;

/** A spot on the right-hand wall, `u` along it from the back corner and `v` up it. */
export const onWall = (u: number, v: number): Point => ({ x: 50 + u, y: 44 + u / 2 - v });

/** Where the first star shines, in the window. */
export const STAR: Point = onWall(26, 30);
/** Where the family spirit's lights come to rest: the heart of the didukh in the corner. */
export const HEART: Point = { x: 42, y: 31 };
/** Where the didukh stands in the corner, its foot on the floor. */
export const CORNER: Point = { x: 42, y: 56 };

/** Where spirit light `n` of `of` is, `since` ms after the star was lit, or null before it sets out. */
export function spiritAt(n: number, of: number, since: number): Point | null {
  const start = (n / of) * SPIRIT_MS * 0.35;
  const p = (since - start) / (SPIRIT_MS * 0.6);
  if (p < 0 || p >= 1) return null;
  const ease = p * p * (3 - 2 * p);
  const loop = Math.sin(p * Math.PI) * (8 + n * 3);
  return {
    x: STAR.x + (HEART.x - STAR.x) * ease,
    y: STAR.y + (HEART.y - STAR.y) * ease - loop,
  };
}

/** How warmly the didukh glows `since` ms after the star was lit: rising as the lights arrive. */
export function innerGlow(since: number | null): number {
  if (since === null) return 0;
  return Math.min(1, Math.max(0, (since - SPIRIT_MS * 0.4) / (SPIRIT_MS * 0.6)));
}

/** The room: the floor, the two log walls with their seams, and the window onto the snowy night. */
export function room(ctx: CanvasRenderingContext2D, time: number) {
  ctx.fillStyle = colors.night;
  ctx.fillRect(0, 0, 100, 100);
  // The room's corners: the back corner on the floor and up the walls, and the floor's edges.
  const back = { x: 50, y: 44 };
  const left = { x: 6, y: 66 };
  const right = { x: 94, y: 66 };
  const front = { x: 50, y: 88 };
  const down = (p: Point, by: number) => ({ x: p.x, y: p.y + by });
  face(ctx, [left, back, right, front], colors.wood);
  face(ctx, [left, front, down(front, 6), down(left, 6)], colors.cocoa);
  face(ctx, [front, right, down(right, 6), down(front, 6)], colors.cocoa);
  face(ctx, [left, back, down(back, -44), down(left, -44)], colors.gingerbread);
  face(ctx, [back, right, down(right, -44), down(back, -44)], colors.wood);
  ctx.strokeStyle = colors.cocoa;
  ctx.lineWidth = 0.4;
  for (let v = 4; v < 44; v += 5) {
    ctx.beginPath();
    ctx.moveTo(6, 66 - v);
    ctx.lineTo(50, 44 - v);
    ctx.lineTo(94, 66 - v);
    ctx.stroke();
  }
  const pane = [onWall(16, 20), onWall(36, 20), onWall(36, 40), onWall(16, 40)];
  face(ctx, pane, colors.dusk);
  ctx.save();
  outline(ctx, pane);
  ctx.clip();
  ctx.fillStyle = colors.snow;
  for (let n = 0; n < 18; n++) {
    const x = 64 + ((n * 37) % 22) + Math.sin(time / 800 + n) * 0.8;
    const y = ((time / 60 + n * 23) % 40) + 4;
    ctx.beginPath();
    ctx.arc(x, y, 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  // The window's frame and its cross.
  ctx.strokeStyle = colors.cream;
  ctx.lineWidth = 0.8;
  outline(ctx, pane);
  for (const [from, to] of [
    [onWall(26, 20), onWall(26, 40)],
    [onWall(16, 30), onWall(36, 30)],
  ] as const) {
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(to.x, to.y);
  }
  ctx.stroke();
}

/** The first star in the window, brightening slowly over `since` ms; nothing before it is lit. */
export function firstStar(ctx: CanvasRenderingContext2D, since: number | null) {
  if (since === null) return;
  const bright = Math.min(1, since / 700);
  glow(ctx, STAR.x, STAR.y - 4, 8, bright);
  ctx.fillStyle = colors.glow;
  ctx.globalAlpha = bright;
  ctx.beginPath();
  for (let k = 0; k < 10; k++) {
    const r = k % 2 ? 0.9 : 2.4;
    const a = (k / 10) * Math.PI * 2 - Math.PI / 2;
    ctx.lineTo(STAR.x + Math.cos(a) * r, STAR.y - 4 + Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;
}

/** The family spirit's soft lights, drifting from the star to the sheaf. */
export function spirits(ctx: CanvasRenderingContext2D, since: number | null, time: number) {
  if (since === null) return;
  for (let n = 0; n < 4; n++) {
    const at = spiritAt(n, 4, since);
    if (!at) continue;
    const breathe = 0.8 + 0.2 * Math.sin(time / 300 + n);
    glow(ctx, at.x, at.y, 5, breathe);
    ctx.fillStyle = colors.glow;
    ctx.beginPath();
    ctx.arc(at.x, at.y, 0.9, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** The table with its embroidered cloth, and a candle whose flame leans gently to the pointer. */
export function table(ctx: CanvasRenderingContext2D, time: number, pointer: Point | undefined) {
  box(ctx, 8, 4, 12, 9, 8, colors.cream, colors.wood, colors.cocoa);
  // The cloth's cross-stitched hem along its lit front edge.
  ctx.fillStyle = colors.berry;
  for (let k = 0; k < 6; k++) ctx.fillRect(45.6 + k * 2, 69.6 + k, 1.1, 1.1);
  const lean = pointer ? Math.max(-1.2, Math.min(1.2, (pointer.x - 56) / 15)) : 0;
  const flicker = Math.sin(time / 210) * 0.15 + Math.sin(time / 130) * 0.08;
  glow(ctx, 55.5, 62, 16, 0.9 + flicker);
  ctx.fillStyle = colors.cream;
  ctx.fillRect(54.7, 63, 1.6, 6);
  ctx.fillStyle = colors.lantern;
  ctx.beginPath();
  ctx.moveTo(54.7, 63);
  ctx.quadraticCurveTo(55.5 + lean, 59.6 - flicker * 2, 55.5 + lean * 1.3, 58.4 - flicker * 2);
  ctx.quadraticCurveTo(55.5 + lean, 60.6, 56.3, 63);
  ctx.fill();
}
