/**
 * The tin targets: stars, ducks, bullseyes and the gold present, each a flat
 * cut-out with a darker edge to its lower right, as the light falls from the
 * upper left. A knocked target tips back flat on its rail and stands up again,
 * and the one under the sights glows warm.
 */
import { glow } from '../../../src/northpole/diorama';
import { theme } from '../../../src/northpole/theme';
import { blob, type Ctx } from './brushes';
import { type Knock, RESET, type Target } from './targets';

const { colors } = theme;

/** How long a target takes to tip over, and to stand back up, in ms. */
const TIP = 220;
/** How thin a flat target still shows on its rail, as a fraction of standing. */
const FLAT = 0.12;

/** How upright a target is at `time`, from 1 standing to `FLAT` lying knocked down. */
export function uprightness(knocks: readonly Knock[], target: Target, time: number): number {
  const knock = knocks.find((k) => k.lane === target.lane && k.slot === target.slot);
  const since = knock ? time - knock.at : RESET;
  if (since >= RESET || since < 0) return 1;
  const tipping = Math.min(1, since / TIP, (RESET - since) / TIP);
  return FLAT + (1 - FLAT) * Math.cos((tipping * Math.PI) / 2);
}

/** A five-pointed star of radius `r` round (0, -r). */
function starPath(ctx: Ctx, r: number): void {
  ctx.beginPath();
  for (let n = 0; n < 10; n++) {
    const a = -Math.PI / 2 + (n * Math.PI) / 5;
    const reach = n % 2 ? r * 0.45 : r;
    ctx.lineTo(Math.cos(a) * reach, -r + Math.sin(a) * reach);
  }
  ctx.closePath();
}

function star(ctx: Ctx, r: number): void {
  ctx.translate(0.6, 0.6);
  ctx.fillStyle = colors.gingerbread;
  starPath(ctx, r);
  ctx.fill();
  ctx.translate(-0.6, -0.6);
  ctx.fillStyle = colors.gold;
  starPath(ctx, r);
  ctx.fill();
  ctx.fillStyle = colors.glow;
  blob(ctx, -r * 0.2, -r * 1.2, r * 0.18);
}

function duck(ctx: Ctx, r: number, time: number): void {
  const paddle = Math.sin(time / 160) * 0.3;
  for (const [dx, body, head] of [
    [0.6, colors.gingerbread, colors.gingerbread],
    [0, colors.gold, colors.gold],
  ] as const) {
    ctx.fillStyle = body;
    blob(ctx, dx, -r * 0.55 + dx, r, r * 0.55);
    ctx.fillStyle = head;
    blob(ctx, -r * 0.55 + dx, -r * 1.25 + dx + paddle, r * 0.42);
  }
  ctx.fillStyle = colors.berry;
  ctx.beginPath();
  ctx.moveTo(-r * 0.9, -r * 1.35 + paddle);
  ctx.lineTo(-r * 1.45, -r * 1.2 + paddle);
  ctx.lineTo(-r * 0.9, -r * 1.05 + paddle);
  ctx.fill();
  ctx.fillStyle = colors.ink;
  blob(ctx, -r * 0.6, -r * 1.35 + paddle, r * 0.08);
  ctx.fillStyle = colors.gingerbread;
  blob(ctx, r * 0.2, -r * 0.65, r * 0.45, r * 0.22);
}

function bullseye(ctx: Ctx, r: number): void {
  ctx.fillStyle = colors.wood;
  ctx.fillRect(-0.5, -5, 1, 5);
  const centre = -5 - r;
  ctx.fillStyle = colors.slabShade;
  blob(ctx, 0.6, centre + 0.6, r);
  const rings = [colors.berry, colors.snow, colors.berry, colors.snow, colors.gold];
  rings.forEach((ring, n) => {
    ctx.fillStyle = ring;
    blob(ctx, 0, centre, r * (1 - n * 0.2));
  });
}

function present(ctx: Ctx, r: number): void {
  ctx.strokeStyle = colors.muted;
  ctx.lineWidth = 0.3;
  ctx.beginPath();
  ctx.moveTo(0, -2 * r);
  ctx.lineTo(0, -2 * r - 4);
  ctx.stroke();
  ctx.fillStyle = colors.gingerbread;
  ctx.fillRect(-r + 0.6, -2 * r + 0.6, 2 * r, 2 * r);
  ctx.fillStyle = colors.gold;
  ctx.fillRect(-r, -2 * r, 2 * r, 2 * r);
  ctx.fillStyle = colors.berry;
  ctx.fillRect(-0.6, -2 * r, 1.2, 2 * r);
  ctx.fillRect(-r, -r - 0.6, 2 * r, 1.2);
  blob(ctx, -1, -2 * r - 0.6, 1, 0.6);
  blob(ctx, 1, -2 * r - 0.6, 1, 0.6);
}

/** One target on its rail, tipped back by `upright`, glowing when the sights are on it. */
export function tin(ctx: Ctx, target: Target, upright: number, aimedAt: boolean, time: number) {
  const base = target.y + target.r + (target.kind === 'bullseye' ? 5 : 0);
  if (aimedAt) glow(ctx, target.x, target.y, target.r * 2.4, 0.9);
  ctx.save();
  ctx.translate(target.x, base);
  ctx.scale(1, upright);
  if (target.kind === 'star') star(ctx, target.r);
  else if (target.kind === 'duck') duck(ctx, target.r, time + target.slot * 90);
  else if (target.kind === 'bullseye') bullseye(ctx, target.r);
  else present(ctx, target.r);
  ctx.restore();
}
