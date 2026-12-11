/**
 * The night over the harbour: the dark that falls over the dusk diorama, the
 * northern lights that grow a ribbon for every penguin home, the soft snow,
 * and the dawn that ends a round. All of it moves slowly from `time`.
 */
import { theme } from '../../../src/northpole/theme';

const { colors } = theme;

/** The aurora's ribbon colours, in turn. */
const RIBBONS = [colors.aurora, colors.violet, colors.mint] as const;

/** Night falls over the dusk: the sky darkens most at the top, the snow a little. */
export function nightfall(ctx: CanvasRenderingContext2D) {
  const dark = ctx.createLinearGradient(0, 0, 0, 100);
  dark.addColorStop(0, colors.night);
  dark.addColorStop(0.6, colors.dusk);
  dark.addColorStop(1, colors.shadow);
  ctx.fillStyle = dark;
  ctx.globalAlpha = 0.62;
  ctx.fillRect(0, 0, 100, 100);
  ctx.globalAlpha = 1;
}

/** One ribbon of the northern lights, rippling across the sky at height `y`. */
function ribbon(ctx: CanvasRenderingContext2D, y: number, width: number, time: number, n: number) {
  const wave = (x: number) =>
    y + 3 * Math.sin(x / 15 + time / 2_300 + n * 1.7) + 1.5 * Math.sin(x / 7 - time / 1_700);
  ctx.beginPath();
  for (let x = -2; x <= 102; x += 4) ctx.lineTo(x, wave(x));
  for (let x = 102; x >= -2; x -= 4)
    ctx.lineTo(x, wave(x) - width * (0.7 + 0.3 * Math.sin(x / 9 + n + time / 2_900)));
  ctx.closePath();
  ctx.fill();
}

/**
 * The northern lights: two ribbons at the start, and one more for every
 * penguin home, up to ten, each wider and brighter the more are home.
 */
export function aurora(ctx: CanvasRenderingContext2D, time: number, home: number) {
  const count = 2 + Math.min(home, 8);
  const bright = Math.min(home, 10) / 10;
  for (let n = 0; n < count; n++) {
    ctx.fillStyle = RIBBONS[n % RIBBONS.length] ?? colors.aurora;
    ctx.globalAlpha = 0.14 + 0.12 * bright;
    ribbon(ctx, 16 + (n % 5) * 3.2 + Math.floor(n / 5) * 1.6, 4 + 3 * bright, time, n);
  }
  ctx.globalAlpha = 1;
}

/** Snow falling softly over everything, each flake on its own slow sway. */
export function snowfall(ctx: CanvasRenderingContext2D, time: number) {
  ctx.fillStyle = colors.snow;
  for (let n = 0; n < 34; n++) {
    const fall = (time / (70 + (n % 5) * 12) + n * 31) % 108;
    const x = (n * 37.3 + 3 * Math.sin(time / 1_600 + n)) % 100;
    ctx.globalAlpha = 0.45 + 0.35 * ((n % 3) / 2);
    ctx.beginPath();
    ctx.arc(x, fall - 4, 0.35 + (n % 3) * 0.15, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/** The dawn that ends a round, rising over `amount` from 0 to 1: a warm sky fading down to the ice, and a low sun. */
export function dawn(ctx: CanvasRenderingContext2D, amount: number) {
  if (amount <= 0) return;
  for (let y = 0; y < 70; y += 2) {
    ctx.fillStyle = y < 30 ? colors.duskLow : colors.horizon;
    ctx.globalAlpha = 0.6 * amount * (1 - y / 70);
    ctx.fillRect(0, y, 100, 2);
  }
  ctx.fillStyle = colors.glow;
  ctx.globalAlpha = 0.5 * amount;
  ctx.beginPath();
  ctx.arc(70, 50 - 6 * amount, 6, Math.PI, 0);
  ctx.fill();
  ctx.globalAlpha = 1;
}
