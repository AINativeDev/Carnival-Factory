/**
 * The movie house round the screen: its wooden frame, the velvet curtains
 * drawn back, the marquee with its slowly chasing bulbs, the projector's beam
 * with drifting dust, and the rows of seats on the snow.
 */
import { box, glow, iso, shadow } from '../../../src/northpole/diorama';
import { signFont, theme } from '../../../src/northpole/theme';
import { dustMote } from './reels';
import { SCREEN } from './screen';

const { colors } = theme;

/** The wooden frame behind the screen, and the stage it stands on. */
export function drawFrame(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = colors.wood;
  ctx.fillRect(SCREEN.x - 4, SCREEN.y - 9, SCREEN.w + 8, SCREEN.h + 14);
  ctx.fillStyle = colors.cocoa;
  ctx.fillRect(SCREEN.x - 4, SCREEN.y + SCREEN.h + 2, SCREEN.w + 8, 3);
}

/** The marquee board over the screen, with bulbs that chase along its edge. */
export function drawMarquee(ctx: CanvasRenderingContext2D, time: number) {
  const x = SCREEN.x - 2;
  const y = SCREEN.y - 8;
  const w = SCREEN.w + 4;
  ctx.fillStyle = colors.berry;
  ctx.fillRect(x, y, w, 6);
  const bulbs = 18;
  for (let n = 0; n < bulbs; n++) {
    const lit = 0.55 + 0.45 * Math.sin(time / 500 - n * 0.7);
    ctx.globalAlpha = lit;
    ctx.fillStyle = colors.glow;
    ctx.fillRect(x + 1 + (n * (w - 2)) / bulbs, y + 0.4, 1.4, 1);
    ctx.fillRect(x + 1 + (n * (w - 2)) / bulbs, y + 4.6, 1.4, 1);
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = colors.cream;
  ctx.textAlign = 'center';
  ctx.font = signFont('serif', 3.6);
  ctx.fillText('THE AIND THEATER', 50, y + 4);
}

/** The curtains, drawn back to either side of the screen in gathered folds. */
export function drawCurtains(ctx: CanvasRenderingContext2D) {
  for (const side of [-1, 1]) {
    const edge = side < 0 ? SCREEN.x : SCREEN.x + SCREEN.w;
    for (let n = 0; n < 4; n++) {
      ctx.fillStyle = n % 2 ? colors.berry : colors.cocoa;
      ctx.fillRect(edge + side * (n * 1.4) - (side < 0 ? 0 : 1.4), SCREEN.y, 1.4, SCREEN.h);
    }
  }
}

/** The projector's cone of light from the back of the house, with dust floating in it. */
export function drawBeam(ctx: CanvasRenderingContext2D, time: number) {
  ctx.globalAlpha = 0.14;
  ctx.fillStyle = colors.glow;
  ctx.beginPath();
  ctx.moveTo(50, 92);
  ctx.lineTo(SCREEN.x + 4, SCREEN.y + SCREEN.h);
  ctx.lineTo(SCREEN.x + SCREEN.w - 4, SCREEN.y + SCREEN.h);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 0.6;
  for (let n = 0; n < 12; n++) {
    const { along, across } = dustMote(time, n);
    const y = SCREEN.y + SCREEN.h + (92 - SCREEN.y - SCREEN.h) * (1 - along);
    const half = (SCREEN.w / 2 - 4) * (1 - (y - SCREEN.y - SCREEN.h) / (92 - SCREEN.y - SCREEN.h));
    ctx.fillRect(50 + (across - 0.5) * 2 * half, y, 0.7, 0.7);
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = colors.slabShade;
  ctx.fillRect(47, 90, 6, 4);
}

/** Two rows of red seats on the snow, facing the screen, with a warm glow from the screen on them. */
export function drawSeats(ctx: CanvasRenderingContext2D) {
  glow(ctx, 50, 62, 30, 0.35);
  for (const row of [0, 1]) {
    for (let n = 0; n < 4; n++) {
      const gx = -12 + n * 7;
      const gy = -4 + row * 8;
      const under = iso(gx + 2.5, gy + 2);
      shadow(ctx, under.x, under.y, 7);
      box(ctx, gx, gy, 5, 4, 4, colors.berry, colors.berry, colors.shadow);
    }
  }
}
