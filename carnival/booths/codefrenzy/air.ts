/**
 * What's in the air round the station: the warm smell of cinnamon and
 * sweetness drawn as soft ribbons and spices drifting up into the dusk, and
 * snow falling slowly through it all. Every piece moves from `time` alone.
 */
import { theme } from '../../../src/northpole/theme';
import { type Ctx, disc, star } from './brushes';
import { CAULDRONS } from './stand';

const { colors } = theme;

/** A drifting spice: where it starts across the scene, how long it takes to rise, and what it is. */
const SPICES: readonly { x: number; period: number; kind: number }[] = [
  { x: 16, period: 9_000, kind: 0 },
  { x: 40, period: 11_000, kind: 1 },
  { x: 62, period: 10_000, kind: 2 },
  { x: 84, period: 12_500, kind: 0 },
  { x: 28, period: 13_000, kind: 2 },
  { x: 74, period: 8_500, kind: 1 },
];

/** A cinnamon stick at (x, y), turned by `turn`, faded to `alpha`. */
function cinnamon(ctx: Ctx, x: number, y: number, turn: number, alpha: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(turn);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = colors.gingerbread;
  ctx.fillRect(-0.6, -2.2, 1.2, 4.4);
  ctx.fillStyle = colors.cocoa;
  ctx.fillRect(-0.15, -2.2, 0.3, 4.4);
  ctx.restore();
  ctx.globalAlpha = 1;
}

/** The smell of the wine: a wavy ribbon of warm air curling up from each cauldron. */
function ribbons(ctx: Ctx, time: number) {
  CAULDRONS.forEach((c, n) => {
    ctx.strokeStyle = n % 2 ? colors.lantern : colors.horizon;
    ctx.lineWidth = 0.6;
    ctx.globalAlpha = 0.28;
    ctx.beginPath();
    for (let k = 0; k <= 16; k++) {
      const y = c.y - 34 - k * 1.6;
      const x = c.x + Math.sin(k * 0.6 - time / 900 + n * 2) * (1.5 + k * 0.2);
      if (k) ctx.lineTo(x, y);
      else ctx.moveTo(x, y);
    }
    ctx.stroke();
  });
  ctx.globalAlpha = 1;
}

/** Cinnamon sticks, orange slices and star anise floating up and fading, as the smell carries. */
function spices(ctx: Ctx, time: number) {
  SPICES.forEach((spice, n) => {
    const p = ((time + n * 1_900) % spice.period) / spice.period;
    const x = spice.x + Math.sin(p * 6 + n) * 3;
    const y = 62 - p * 52;
    const alpha = Math.min(1, p * 4) * (1 - p) * 0.75;
    const turn = p * 3 + n;
    if (spice.kind === 0) cinnamon(ctx, x, y, turn, alpha);
    else if (spice.kind === 1) {
      disc(ctx, x, y, 1.4, colors.gingerbread, alpha);
      disc(ctx, x, y, 1, colors.gold, alpha);
    } else {
      ctx.globalAlpha = alpha;
      star(ctx, x, y, 1.5, colors.cocoa, turn, 8);
      ctx.globalAlpha = 1;
    }
  });
}

/** Snow falling slowly over the whole scene. */
function snowfall(ctx: Ctx, time: number) {
  for (let k = 0; k < 28; k++) {
    const fall = (time / (7_000 + (k % 5) * 900) + k * 0.137) % 1;
    const x = (k * 37.3 + Math.sin(time / 1_500 + k) * 2) % 100;
    disc(ctx, x, fall * 100, 0.35 + (k % 3) * 0.15, colors.snow, 0.75);
  }
}

/** Everything in the air, behind the HUD and in front of the station. */
export function air(ctx: Ctx, time: number) {
  ribbons(ctx, time);
  spices(ctx, time);
  snowfall(ctx, time);
}
