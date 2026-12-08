/**
 * The glass mug under the spout, the game's focus: it slides in, fills with
 * cocoa you can see rising through the glass towards its gold line, gets its
 * toppings by how well it was poured (cream, marshmallows and a candy cane
 * for a perfect one, drips for a spill) and slides away to the customer.
 */
import { theme } from '../../../src/northpole/theme';
import { type Ctx, dot, onFace, oval, poly } from './brush';
import { SPOUT, TRAY } from './machine';
import { levelOf, SERVE, TARGET, WAIT, type Game, type Verdict } from './pour';
import { steam } from './steam';

const { colors } = theme;

/** The mug's half width and height, in the square's units. */
const RX = 5.6;
const TALL = 14.5;
/** How long, in ms, a mug takes to slide in, and to slide out at the end of its serve. */
const SLIDE = 450;

/** Eases a share from 0 to 1 in and out. */
const ease = (t: number) => t * t * (3 - 2 * t);

/**
 * How far the mug is slid off to the side at `time`, and how much it shows:
 * in from the left as it arrives, out to the right as its serve ends.
 */
export function slideOf(game: Game, time: number) {
  const arriving = Math.min(1, Math.max(0, (time - game.pourStart) / SLIDE));
  if (game.stoppedAt === null || game.mode === 'over')
    return { dx: (ease(arriving) - 1) * 9, alpha: arriving };
  const leaving = Math.min(1, Math.max(0, (time - game.stoppedAt - (SERVE - SLIDE)) / SLIDE));
  return { dx: ease(leaving) * 9, alpha: 1 - leaving };
}

/** The toppings a cup earns, as the number of marshmallows, and whether it gets cream and a cane. */
export function toppingsFor(verdict: Verdict | null) {
  if (verdict === 'perfect') return { marshmallows: 3, cream: true, cane: true };
  if (verdict === 'great') return { marshmallows: 2, cream: true, cane: false };
  if (verdict === 'good') return { marshmallows: 1, cream: false, cane: false };
  return { marshmallows: 0, cream: false, cane: false };
}

/** The glass's outline, from its foot at (x, base) up to its rim. */
function glassPath(ctx: Ctx, x: number, base: number) {
  ctx.beginPath();
  ctx.ellipse(x, base, RX, RX * 0.35, 0, 0, Math.PI);
  ctx.lineTo(x - RX, base - TALL);
  ctx.ellipse(x, base - TALL, RX, RX * 0.35, 0, Math.PI, 0, true);
  ctx.closePath();
}

/** The cream, marshmallows and candy cane on top of a well poured cup, at its surface `top`. */
function toppings(ctx: Ctx, x: number, top: number, verdict: Verdict | null) {
  const earned = toppingsFor(verdict);
  if (earned.cane) {
    ctx.lineWidth = 1.1;
    ctx.lineCap = 'round';
    ctx.strokeStyle = colors.snow;
    ctx.beginPath();
    ctx.moveTo(x + 2.5, top + 1);
    ctx.lineTo(x + 4.2, top - 7);
    ctx.arc(x + 5.6, top - 7, 1.4, Math.PI, 0);
    ctx.stroke();
    ctx.strokeStyle = colors.berry;
    ctx.setLineDash([0.9, 0.9]);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  if (earned.cream) {
    oval(ctx, x, top - 0.6, RX * 0.85, 1.8, colors.cream);
    dot(ctx, x - 0.4, top - 2.4, 2.4, colors.cream);
    dot(ctx, x + 0.3, top - 4.3, 1.5, colors.snowLit);
  }
  for (let n = 0; n < earned.marshmallows; n++) {
    const mx = x - 2.6 + n * 2.6;
    const my = top - (earned.cream ? 2.2 : 0.6) - (n % 2) * 0.8;
    poly(ctx, colors.snowLit, [
      { x: mx - 1, y: my - 0.8 },
      { x: mx + 1, y: my - 1.1 },
      { x: mx + 1.1, y: my + 0.7 },
      { x: mx - 0.9, y: my + 0.9 },
    ]);
  }
}

/** Cocoa running down the glass and pooling on the tray, for a cup poured past its brim. */
function overflow(ctx: Ctx, x: number, base: number, verdict: Verdict | null) {
  if (verdict !== 'spill' && verdict !== 'over') return;
  const drips = verdict === 'spill' ? [-4, -1.5, 2, 4.5] : [3.5];
  ctx.fillStyle = colors.cocoa;
  for (const dx of drips) {
    const long = verdict === 'spill' ? TALL - 1 : 3;
    ctx.beginPath();
    ctx.roundRect(x + dx - 0.5, base - TALL, 1, long, 0.5);
    ctx.fill();
  }
  if (verdict === 'spill') oval(ctx, x + 1, base + 1.2, RX + 3.5, 1.6, colors.cocoa);
}

/** The cocoa falling from the spout to the surface, or a drip while the machine gurgles. */
function stream(ctx: Ctx, x: number, surface: number, game: Game, time: number) {
  if (game.stoppedAt !== null || game.mode === 'over') return;
  const tip = onFace(SPOUT.u, SPOUT.v);
  const since = time - game.pourStart;
  if (since < WAIT) {
    const fall = (since % 250) / 250;
    dot(ctx, tip.x, tip.y + fall * (surface - tip.y), 0.6, colors.cocoa);
    return;
  }
  const wobble = Math.sin(time / 60) * 0.15;
  ctx.fillStyle = colors.cocoa;
  ctx.fillRect(x - 0.8 + wobble, tip.y, 1.6, surface - tip.y);
  ctx.fillStyle = colors.gingerbread;
  ctx.fillRect(x - 0.4 + wobble, tip.y, 0.4, surface - tip.y);
  // Ripples where it lands.
  ctx.strokeStyle = colors.gingerbread;
  ctx.lineWidth = 0.4;
  const ripple = (time % 400) / 400;
  ctx.globalAlpha = 1 - ripple;
  ctx.beginPath();
  ctx.ellipse(x, surface, 1 + ripple * 3, 0.4 + ripple * 1, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 1;
}

/** The mug as the game has it at `time`, its steam bent by `lean` towards the pointer. */
export function mug(ctx: Ctx, game: Game, time: number, lean: number) {
  const foot = onFace(TRAY.u, TRAY.v);
  const slide = slideOf(game, time);
  const x = foot.x + slide.dx;
  const base = foot.y + 0.4;
  const level = levelOf(game, time);
  const surface = base - level * (TALL - 0.8);
  stream(ctx, x, surface, game, time);

  ctx.save();
  ctx.globalAlpha = slide.alpha;
  glassPath(ctx, x, base);
  ctx.fillStyle = colors.ice;
  ctx.globalAlpha = 0.3 * slide.alpha;
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.globalAlpha = slide.alpha;
  ctx.fillStyle = colors.cocoa;
  ctx.fillRect(x - RX, surface, RX * 2, base - surface + RX);
  oval(ctx, x, surface, RX, RX * 0.35, colors.gingerbread);
  ctx.restore();

  // The gold line to pour to, round the glass's front.
  const line = base - TARGET * (TALL - 0.8);
  ctx.strokeStyle = colors.gold;
  ctx.lineWidth = 0.7;
  ctx.globalAlpha = slide.alpha * (0.8 + 0.2 * Math.sin(time / 500));
  ctx.beginPath();
  ctx.ellipse(x, line, RX, RX * 0.35, 0, 0.1, Math.PI - 0.1);
  ctx.stroke();
  dot(ctx, x - RX - 1, line, 0.7, colors.gold, slide.alpha);
  dot(ctx, x + RX + 1, line, 0.7, colors.gold, slide.alpha);

  // The handle, the glint down its lit left and its rim.
  ctx.globalAlpha = slide.alpha * 0.8;
  ctx.strokeStyle = colors.ice;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(x + RX + 0.2, base - TALL * 0.55, 3, -Math.PI / 2.4, Math.PI / 2.4);
  ctx.stroke();
  ctx.fillStyle = colors.snowLit;
  ctx.globalAlpha = slide.alpha * 0.5;
  ctx.fillRect(x - RX + 1, base - TALL + 1.5, 1, TALL - 3);
  ctx.strokeStyle = colors.snowLit;
  ctx.lineWidth = 0.4;
  ctx.beginPath();
  ctx.ellipse(x, base - TALL, RX, RX * 0.35, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = slide.alpha;
  if (game.stoppedAt !== null) {
    toppings(ctx, x, surface, game.verdict);
    overflow(ctx, x, base, game.verdict);
  }
  ctx.restore();
  if (level > 0.25) steam(ctx, x, base - TALL - 1, time, lean, 2, 11);
}
