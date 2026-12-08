/**
 * The sunken plaza under the tree: the stone wall with its waterfall, the
 * shiny gold statue of Prometheus flying in front of it with his ring, and
 * the rink itself, its ice, its rails and the star on the ice the game is
 * played on. Everything stands on the slab, in its 0 to 100 units.
 */
import { box, glow, iso, type Point } from '../../../src/northpole/diorama';
import { theme } from '../../../src/northpole/theme';
import { RINK } from './rink-show';

const { colors } = theme;

/** Where the rink starts on the slab, each way. */
export const LOW = -6;
/** Where the rink ends on the slab, each way. */
export const HIGH = 16;
/** How far the ice sits below the plaza. */
const SINK = 2;

/** The waterfall wall, flat to the viewer, behind the rink's back corner. */
const WALL = { x: 39, y: 49, w: 22, h: 11 };

/** The wall and the water falling down its face at `time`, with mist at its foot. */
export function drawWaterfall(ctx: CanvasRenderingContext2D, time: number) {
  ctx.fillStyle = colors.slabShade;
  ctx.fillRect(WALL.x, WALL.y, WALL.w, WALL.h);
  ctx.fillStyle = colors.slab;
  ctx.fillRect(WALL.x, WALL.y - 1, WALL.w, 1.2);
  ctx.fillStyle = colors.shadow;
  ctx.globalAlpha = 0.5;
  ctx.fillRect(WALL.x + 1.5, WALL.y + 1, WALL.w - 3, WALL.h - 1);
  for (let n = 0; n < 12; n++) {
    const x = WALL.x + 2.2 + n * 1.6;
    ctx.fillStyle = n % 2 ? colors.ice : colors.snowLit;
    ctx.globalAlpha = 0.35;
    ctx.fillRect(x, WALL.y + 1, 0.9, WALL.h - 1);
    // Bright drops slide down each stream, each at its own pace.
    for (let k = 0; k < 2; k++) {
      const drop = ((time / (900 + n * 37) + k * 0.5 + n * 0.17) % 1) * (WALL.h - 2);
      ctx.globalAlpha = 0.75;
      ctx.fillRect(x, WALL.y + 1 + drop, 0.9, 1.4);
    }
  }
  ctx.fillStyle = colors.snowLit;
  for (let n = 0; n < 6; n++) {
    ctx.globalAlpha = 0.18 + 0.1 * Math.sin(time / 700 + n);
    ctx.beginPath();
    ctx.ellipse(WALL.x + 3 + n * 3.2, WALL.y + WALL.h, 2.6, 1, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/** The gold statue on its plinth before the waterfall, flying with fire in his raised hand. */
export function drawStatue(ctx: CanvasRenderingContext2D, time: number, flare: number) {
  const x = 50;
  const y = 57;
  glow(ctx, x, y - 3, 9, 0.7 + flare * 0.3);
  box(ctx, -7.2, -7.2, 2.4, 2.4, 2.5, colors.slab, colors.snowShade, colors.slabShade, 0);
  ctx.strokeStyle = colors.gold;
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  ctx.ellipse(x, y - 4.5, 6.5, 3, -0.15, Math.PI * 0.95, Math.PI * 2.05);
  ctx.stroke();
  ctx.save();
  ctx.translate(x, y - 4.5);
  ctx.rotate(-0.35 + Math.sin(time / 2600) * 0.03);
  ctx.fillStyle = colors.gold;
  ctx.beginPath();
  ctx.ellipse(0, 0, 3.4, 1.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(2, -0.5, 3.4, 0.8);
  ctx.beginPath();
  ctx.arc(-3.6, -0.6, 1, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-2.6, -2.8, 0.7, 2.6);
  ctx.fillStyle = colors.glow;
  ctx.globalAlpha = 0.8;
  ctx.fillRect(-1.6, -0.9, 3.2, 0.5);
  ctx.globalAlpha = 1;
  ctx.restore();
  const flame = 0.8 + 0.2 * Math.sin(time / 230);
  glow(ctx, x - 1, y - 8.8, 3, flame);
  ctx.fillStyle = colors.lantern;
  ctx.beginPath();
  ctx.ellipse(x - 1, y - 8.8, 0.7, 1.1 * flame, 0, 0, Math.PI * 2);
  ctx.fill();
}

/** The four corners of the ice, `z` above the plaza. */
const corners = (z: number): Point[] => [
  iso(LOW, LOW, z),
  iso(HIGH, LOW, z),
  iso(HIGH, HIGH, z),
  iso(LOW, HIGH, z),
];

function path(ctx: CanvasRenderingContext2D, points: readonly Point[]) {
  ctx.beginPath();
  points.forEach((p, n) => {
    if (n) ctx.lineTo(p.x, p.y);
    else ctx.moveTo(p.x, p.y);
  });
  ctx.closePath();
}

/** Where the star on the ice is, in 0 to 100 units: the rink's front. */
export const STAR = iso(
  RINK.cx + RINK.loop * Math.SQRT1_2,
  RINK.cy + RINK.loop * Math.SQRT1_2,
  -SINK,
);

/** The sunken ice, its inner walls, the drifting shine, the star, and a light that follows the pointer. */
export function drawIce(
  ctx: CanvasRenderingContext2D,
  time: number,
  near: number,
  pointer: Point | undefined,
) {
  const [back = STAR, right = STAR, , left = STAR] = corners(0);
  ctx.fillStyle = colors.slabShade;
  path(ctx, [
    left,
    back,
    right,
    iso(HIGH, LOW, -SINK),
    iso(LOW, LOW, -SINK),
    iso(LOW, HIGH, -SINK),
  ]);
  ctx.fill();
  const ice = ctx.createLinearGradient(30, 60, 70, 84);
  ice.addColorStop(0, colors.snowLit);
  ice.addColorStop(0.4, colors.ice);
  ice.addColorStop(1, colors.slab);
  ctx.fillStyle = ice;
  path(ctx, corners(-SINK));
  ctx.fill();
  ctx.save();
  path(ctx, corners(-SINK));
  ctx.clip();
  const drift = ((time / 6000) % 1) * 60 - 10;
  ctx.fillStyle = colors.snowLit;
  ctx.globalAlpha = 0.25;
  ctx.beginPath();
  ctx.ellipse(20 + drift, 70, 9, 2.2, -0.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  if (pointer) {
    glow(ctx, pointer.x, pointer.y, 9, 1.4);
    ctx.fillStyle = colors.snowLit;
    ctx.globalAlpha = 0.35;
    ctx.beginPath();
    ctx.ellipse(pointer.x, pointer.y, 5, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.restore();
  glow(ctx, STAR.x, STAR.y, 5 + near * 3, 0.8 + near);
  ctx.fillStyle = colors.gold;
  ctx.globalAlpha = 0.8 + near * 0.2;
  ctx.beginPath();
  for (let k = 0; k < 10; k++) {
    const a = -Math.PI / 2 + (k * Math.PI) / 5;
    const r = k % 2 ? 1.2 : 2.9 + near * 0.6;
    ctx.lineTo(STAR.x + Math.cos(a) * r * 1.3, STAR.y + Math.sin(a) * r * 0.65);
  }
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;
}

/** The low gold-capped rail round the rink's two front sides, drawn over the skaters' feet. */
export function drawFrontRail(ctx: CanvasRenderingContext2D) {
  const [, right = STAR, front = STAR, left = STAR] = corners(0);
  ctx.fillStyle = colors.snowShade;
  ctx.globalAlpha = 0.55;
  path(ctx, [
    left,
    front,
    right,
    { x: right.x, y: right.y - 1.6 },
    { x: front.x, y: front.y - 1.6 },
    { x: left.x, y: left.y - 1.6 },
  ]);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.strokeStyle = colors.gold;
  ctx.lineWidth = 0.5;
  ctx.beginPath();
  ctx.moveTo(left.x, left.y - 1.6);
  ctx.lineTo(front.x, front.y - 1.6);
  ctx.lineTo(right.x, right.y - 1.6);
  ctx.stroke();
}
