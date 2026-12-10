/**
 * The cave's mouth at the back, and the fairytale night beyond it: the dusk
 * sky with its stars and a crescent moon, the northern lights rippling slowly,
 * far mountains and a little ice castle with warm windows on the hill.
 */
import { glow } from '../../../src/northpole/diorama';
import { theme } from '../../../src/northpole/theme';
import { type Ctx, disc, face, pts, sparkle } from './brushes';

const { colors } = theme;

/** The arch of the cave's mouth, as an outline to fill or clip to. */
export function mouth(ctx: Ctx) {
  ctx.beginPath();
  ctx.moveTo(24, 80);
  ctx.lineTo(25, 50);
  ctx.quadraticCurveTo(27, 24, 50, 21);
  ctx.quadraticCurveTo(73, 24, 75, 50);
  ctx.lineTo(76, 80);
  ctx.closePath();
}

/** The sky in the mouth: dusk at the top warming to the horizon. */
function sky(ctx: Ctx) {
  const bands: readonly (readonly [string, number, number])[] = [
    [colors.dusk, 20, 46],
    [colors.duskLow, 46, 62],
    [colors.horizon, 62, 80],
  ];
  for (const [colour, top, bottom] of bands) {
    ctx.fillStyle = colour;
    ctx.fillRect(20, top, 60, bottom - top + 0.5);
  }
  ctx.fillStyle = colors.duskLow;
  ctx.globalAlpha = 0.5;
  ctx.fillRect(20, 40, 60, 8);
  ctx.globalAlpha = 1;
}

/** Stars that twinkle slowly, each to its own beat. */
function stars(ctx: Ctx, time: number) {
  for (let n = 0; n < 14; n++) {
    const x = 28 + ((n * 37) % 44);
    const y = 25 + ((n * 23) % 20);
    const twinkle = 0.55 + 0.45 * Math.sin(time / 1_100 + n * 2.3);
    disc(ctx, x, y, 0.35, colors.snow, twinkle);
  }
  sparkle(ctx, 40, 29, 1.4, colors.glow, 0.7 + 0.3 * Math.sin(time / 1_400));
}

/** The northern lights: three soft ribbons waving across the sky at different speeds. */
function aurora(ctx: Ctx, time: number) {
  const ribbons: readonly (readonly [string, number, number])[] = [
    [colors.aurora, 33, 3_000],
    [colors.mint, 38, 4_200],
    [colors.violet, 30, 5_100],
  ];
  ribbons.forEach(([colour, base, beat], r) => {
    ctx.fillStyle = colour;
    ctx.globalAlpha = 0.22;
    ctx.beginPath();
    for (let x = 22; x <= 78; x += 2) {
      const y = base + 3 * Math.sin(x / 7 + time / beat + r) + r;
      if (x === 22) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    for (let x = 78; x >= 22; x -= 2) {
      const y = base + 3 * Math.sin(x / 7 + time / beat + r) + r + 6 + 2 * Math.sin(x / 4);
      ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
  });
  ctx.globalAlpha = 1;
}

/** The crescent moon, high on the right. */
function moon(ctx: Ctx) {
  disc(ctx, 63, 30, 3.6, colors.cream);
  disc(ctx, 64.6, 29, 3.2, colors.dusk);
}

/** The far mountains, and a small ice castle on the hill with its windows lit. */
function castle(ctx: Ctx, time: number) {
  face(
    ctx,
    colors.mountainFar,
    pts(20, 72, 32, 58, 41, 66, 52, 55, 66, 67, 80, 60, 80, 80, 20, 80),
  );
  face(ctx, colors.mountain, pts(20, 76, 30, 70, 46, 74, 60, 69, 80, 75, 80, 80, 20, 80));
  // The castle: a keep between two spired towers, lit from the left.
  face(ctx, colors.hill, pts(45, 70, 45, 62, 55, 62, 55, 70));
  face(ctx, colors.mountainFar, pts(50, 70, 50, 62, 55, 62, 55, 70));
  for (const [x, h] of [
    [43, 12],
    [55, 12],
    [49, 15],
  ] as const) {
    face(ctx, colors.hill, pts(x, 70, x, 70 - h + 3, x + 2, 70 - h + 3, x + 2, 70));
    face(ctx, colors.mountainFar, pts(x + 1, 70, x + 1, 70 - h + 3, x + 2, 70 - h + 3, x + 2, 70));
    face(ctx, colors.violet, pts(x - 0.6, 70 - h + 3, x + 1, 70 - h - 1, x + 2.6, 70 - h + 3));
  }
  const lit = 0.75 + 0.25 * Math.sin(time / 1_700);
  for (const [x, y] of [
    [47, 66],
    [52, 66],
    [49.5, 63],
  ] as const)
    disc(ctx, x, y, 0.55, colors.lantern, lit);
  glow(ctx, 50, 66, 5, 0.6);
}

/** Paints the night seen through the cave's mouth, clipped to its arch. */
export function opening(ctx: Ctx, time: number) {
  ctx.save();
  mouth(ctx);
  ctx.clip();
  sky(ctx);
  stars(ctx, time);
  aurora(ctx, time);
  moon(ctx);
  castle(ctx, time);
  ctx.restore();
}
