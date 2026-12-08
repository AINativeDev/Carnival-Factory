/**
 * The plaza round the rink: a ring of flags waving on tall poles, and the
 * bundled-up tourists along the rails, phones and cameras up, each catching
 * a photo now and then with a soft sparkle. The ones at the back face us;
 * the two at the rink's side corners look on with their backs to us.
 */
import { iso, shadow, type Point } from '../../../src/northpole/diorama';
import { theme } from '../../../src/northpole/theme';
import { HIGH, LOW } from './plaza';

const { colors } = theme;

/** Where the tourists stand on the slab, and whether they face us. */
const BACK_ROW: readonly (readonly [gx: number, gy: number])[] = [
  [LOW - 2.5, 1],
  [LOW - 2.5, 6],
  [LOW - 2.5, 11],
  [LOW - 2.5, 15],
  [1, LOW - 2.5],
  [6, LOW - 2.5],
  [11, LOW - 2.5],
  [15, LOW - 2.5],
  [19, LOW - 5],
];
const FRONT_ROW: readonly (readonly [gx: number, gy: number])[] = [
  [HIGH + 2.5, -3.5],
  [-3.5, HIGH + 2.5],
];
/** The coats the crowd wraps up in. */
const COATS = [colors.berry, colors.mint, colors.violet, colors.gold, colors.ice, colors.pine];
/** The flags round the rink, along its two back sides. */
const FLAGS: readonly (readonly [gx: number, gy: number])[] = [
  [LOW - 5, -1],
  [LOW - 5, 5],
  [LOW - 5, 11],
  [LOW - 5, 17],
  [-1, LOW - 5],
  [5, LOW - 5],
  [11, LOW - 5],
  [17, LOW - 5],
];

/** How bright tourist `n`'s photo sparkle is at `time`: mostly nothing, now and then a soft rise and fall. */
function photoSparkle(n: number, time: number) {
  const phase = (time / (5200 + n * 610) + n * 0.37) % 1;
  return phase < 0.12 ? Math.sin((phase / 0.12) * Math.PI) : 0;
}

/** The flags on their poles, waving slowly in the wind. */
export function drawFlags(ctx: CanvasRenderingContext2D, time: number) {
  FLAGS.forEach(([gx, gy], n) => {
    const foot = iso(gx, gy);
    ctx.fillStyle = colors.snowShade;
    ctx.fillRect(foot.x - 0.2, foot.y - 13, 0.4, 13);
    const wave = Math.sin(time / 600 + n) * 0.6;
    ctx.fillStyle = COATS[n % COATS.length] ?? colors.berry;
    ctx.beginPath();
    ctx.moveTo(foot.x + 0.2, foot.y - 13);
    ctx.quadraticCurveTo(foot.x + 2, foot.y - 13.4 + wave, foot.x + 3.8, foot.y - 12.6 + wave);
    ctx.lineTo(foot.x + 3.8, foot.y - 10.6 + wave);
    ctx.quadraticCurveTo(foot.x + 2, foot.y - 11.4 + wave, foot.x + 0.2, foot.y - 11);
    ctx.closePath();
    ctx.fill();
  });
}

/** One tourist at `at` in a puffy coat and hat, phone up when they face us. */
function tourist(
  ctx: CanvasRenderingContext2D,
  at: Point,
  n: number,
  facing: boolean,
  time: number,
) {
  const { x, y } = at;
  const bob = Math.sin(time / 900 + n * 2.1) * 0.25;
  shadow(ctx, x, y, 4);
  ctx.fillStyle = COATS[n % COATS.length] ?? colors.berry;
  ctx.beginPath();
  ctx.ellipse(x, y - 2.6 + bob, 1.7, 2.6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = colors.shadow;
  ctx.globalAlpha = 0.3;
  ctx.beginPath();
  ctx.ellipse(x + 0.7, y - 2.5 + bob, 0.9, 2.3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = facing ? colors.cream : colors.cocoa;
  ctx.beginPath();
  ctx.arc(x, y - 5.9 + bob, 1.05, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COATS[(n + 2) % COATS.length] ?? colors.snow;
  ctx.beginPath();
  ctx.arc(x, y - 6.3 + bob, 1.1, Math.PI, Math.PI * 2);
  ctx.fill();
  if (!facing) return;
  const phone = { x: x + 1.4, y: y - 6.2 + bob };
  ctx.fillStyle = colors.ink;
  ctx.fillRect(phone.x - 0.5, phone.y - 0.8, 1, 1.5);
  const sparkle = photoSparkle(n, time);
  if (sparkle <= 0) return;
  ctx.fillStyle = colors.snowLit;
  ctx.globalAlpha = sparkle * 0.9;
  ctx.beginPath();
  ctx.moveTo(phone.x, phone.y - 2.2);
  ctx.lineTo(phone.x + 0.4, phone.y - 0.4);
  ctx.lineTo(phone.x + 2, phone.y);
  ctx.lineTo(phone.x + 0.4, phone.y + 0.4);
  ctx.lineTo(phone.x, phone.y + 2);
  ctx.lineTo(phone.x - 0.4, phone.y + 0.4);
  ctx.lineTo(phone.x - 2, phone.y);
  ctx.lineTo(phone.x - 0.4, phone.y - 0.4);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;
}

/** The tourists behind the rink's back rails, facing us with their phones up. */
export function drawBackCrowd(ctx: CanvasRenderingContext2D, time: number) {
  BACK_ROW.forEach(([gx, gy], n) => {
    tourist(ctx, iso(gx, gy), n, true, time);
  });
}

/** The two tourists at the rink's side corners, their backs to us. */
export function drawFrontCrowd(ctx: CanvasRenderingContext2D, time: number) {
  FRONT_ROW.forEach(([gx, gy], n) => {
    tourist(ctx, iso(gx, gy), n + BACK_ROW.length, false, time);
  });
}
