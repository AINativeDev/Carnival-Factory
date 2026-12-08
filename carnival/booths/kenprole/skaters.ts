/**
 * The skaters on the ice: little bundled-up figures in coats, scarves and
 * bobble hats, gliding round their loop, arms out and turning fast in a
 * figure-eight, and waving at whoever points near them. The gold-coated one
 * leads, the skater the game watches.
 */
import { iso, shadow, type Point } from '../../../src/northpole/diorama';
import { theme } from '../../../src/northpole/theme';
import { type Rink, skaterAt, SKATERS } from './rink-show';

const { colors } = theme;

/** Each skater's coat, scarf, hat and face, the gold one first. */
const OUTFITS: readonly (readonly [coat: string, scarf: string, hat: string, face: string])[] = [
  [colors.gold, colors.berry, colors.berry, colors.cream],
  [colors.berry, colors.snow, colors.mint, colors.gingerbread],
  [colors.violet, colors.gold, colors.snow, colors.cream],
  [colors.mint, colors.berry, colors.violet, colors.wood],
  [colors.ice, colors.violet, colors.gold, colors.gingerbread],
  [colors.cocoa, colors.mint, colors.berry, colors.cream],
];

/** How far the ice sits below the plaza, as the plaza draws it. */
const ICE = -2;

/** One skater standing at `at`: `turn` is which way they face, `spin` how far into a spin, `wave` a raised arm. */
function skater(
  ctx: CanvasRenderingContext2D,
  at: Point,
  outfit: (typeof OUTFITS)[number],
  turn: number,
  spin: number,
  wave: number,
  stride: number,
) {
  const [coat, scarf, hat, face] = outfit;
  const { x, y } = at;
  shadow(ctx, x, y, 3.2);
  ctx.strokeStyle = colors.ink;
  ctx.lineWidth = 0.55;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - 0.4, y - 2.6);
  ctx.lineTo(x - 0.5 - stride, y - 0.2);
  ctx.moveTo(x + 0.4, y - 2.6);
  ctx.lineTo(x + 0.5 + stride * 0.6, y - 0.3);
  ctx.stroke();
  // Arms swing out round the body as it turns: wider while it spins.
  const reach = 1.8 + spin * 1.4;
  const side = Math.cos(turn) * reach;
  ctx.strokeStyle = coat;
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  ctx.moveTo(x - side, y - 4.3 + Math.sin(turn) * 0.4);
  ctx.lineTo(x + side, y - 4.3 - Math.sin(turn) * 0.4);
  if (wave > 0) {
    ctx.moveTo(x + 0.8, y - 4.6);
    ctx.lineTo(x + 1.6, y - 6.2 - Math.sin(wave) * 0.4);
  }
  ctx.stroke();
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.ellipse(x, y - 3.9, 1.25, 1.7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = colors.shadow;
  ctx.globalAlpha = 0.3;
  ctx.beginPath();
  ctx.ellipse(x + 0.5, y - 3.8, 0.7, 1.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = scarf;
  ctx.fillRect(x - 1, y - 5.6, 2, 0.6);
  ctx.fillRect(x + Math.cos(turn + Math.PI) * 0.9 - 0.25, y - 5.3, 0.5, 1.4);
  ctx.fillStyle = face;
  ctx.beginPath();
  ctx.arc(x, y - 6.4, 0.9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = hat;
  ctx.beginPath();
  ctx.arc(x, y - 6.8, 0.95, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = colors.snow;
  ctx.beginPath();
  ctx.arc(x, y - 7.9, 0.4, 0, Math.PI * 2);
  ctx.fill();
}

/** Every skater at `time`, back to front so the nearer ones stand in front, waving near `pointer`. */
export function drawSkaters(
  ctx: CanvasRenderingContext2D,
  rink: Rink,
  time: number,
  pointer: Point | undefined,
) {
  const skaters = Array.from({ length: SKATERS }, (_, n) => ({ n, ...skaterAt(n, rink, time) }));
  skaters.sort((a, b) => a.gx + a.gy - (b.gx + b.gy));
  for (const { n, gx, gy, spin, facing } of skaters) {
    const at = iso(gx, gy, ICE);
    const near = pointer ? Math.hypot(pointer.x - at.x, pointer.y - at.y) < 9 : false;
    const outfit = OUTFITS.at(n % OUTFITS.length);
    if (!outfit) continue;
    const stride = Math.sin(time / 260 + n * 1.7) * 0.7;
    skater(ctx, at, outfit, facing, spin, near ? time / 140 : 0, stride);
  }
}
