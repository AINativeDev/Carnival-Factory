/**
 * The three big cauldrons the mulled wine brews in: a crackling fire under
 * each iron pot, the wine bubbling at its rim in its flavour's colour, a tag
 * saying which it is, spices tumbling in and the steam that curls up from it.
 */
import { glow, shadow } from '../../../src/northpole/diorama';
import { signFont, theme } from '../../../src/northpole/theme';
import { type Ctx, disc, face, lettering, oval, star } from './brushes';
import { flavourOf } from './menu';
import { CAULDRONS, RIM, type Spot } from './stand';

const { colors } = theme;
/** How deep each pot's bowl hangs below its rim. */
const DEPTH = 9.5;

/** Cauldron `n`'s rim middle, or the middle of the scene for a number with no cauldron. */
export function rimOf(n: number): Spot {
  return CAULDRONS.at(n) ?? { x: 50, y: 72 };
}

/** The fire under a pot: crossed logs and flames that flicker gently, never flash. */
function fire(ctx: Ctx, c: Spot, time: number) {
  const base = c.y + DEPTH + 1.5;
  glow(ctx, c.x, base - 1, 6, 0.55 + 0.1 * Math.sin(time / 230 + c.x));
  face(ctx, colors.cocoa, [
    { x: c.x - 6, y: base - 1 },
    { x: c.x + 5, y: base + 1.2 },
    { x: c.x + 5, y: base + 2.4 },
    { x: c.x - 6, y: base + 0.2 },
  ]);
  face(ctx, colors.wood, [
    { x: c.x + 6, y: base - 1 },
    { x: c.x - 5, y: base + 1.2 },
    { x: c.x - 5, y: base + 2.4 },
    { x: c.x + 6, y: base + 0.2 },
  ]);
  [-5, -2, 2, 5].forEach((dx, k) => {
    const lick = 3.5 + Math.sin(time / 170 + k * 2.1) * 1.2;
    const sway = Math.sin(time / 260 + k) * 0.8;
    face(ctx, k % 2 ? colors.berry : colors.gingerbread, [
      { x: c.x + dx - 1.6, y: base },
      { x: c.x + dx + sway, y: base - lick - 1.5 },
      { x: c.x + dx + 1.6, y: base },
    ]);
    face(ctx, colors.gold, [
      { x: c.x + dx - 0.8, y: base },
      { x: c.x + dx + sway * 0.6, y: base - lick * 0.6 },
      { x: c.x + dx + 0.8, y: base },
    ]);
  });
}

/** The bubbles rising through the wine, each swelling and popping in its own time. */
function bubbles(ctx: Ctx, c: Spot, time: number, lively: number) {
  for (let k = 0; k < 5; k++) {
    const life = (time / (900 - lively * 300) + k * 0.37) % 1;
    const x = c.x + Math.sin(k * 2.4) * (RIM - 3);
    const y = c.y + Math.cos(k * 1.7) * 1.4;
    disc(ctx, x, y, 0.3 + life * 0.8, colors.cream, 0.6 * (1 - life));
  }
}

/** The tag on the pot's front: its flavour, and a mint "0%" for the alcohol-free one. */
function tag(ctx: Ctx, c: Spot, n: number) {
  const flavour = flavourOf(n);
  ctx.fillStyle = colors.cream;
  ctx.beginPath();
  ctx.roundRect(c.x - 5, c.y + 3, 10, 4.4, 1.2);
  ctx.fill();
  disc(ctx, c.x - 3.3, c.y + 5.2, 1, flavour.colour);
  lettering(
    ctx,
    flavour.tag,
    { x: c.x + 0.9, y: c.y + 5.3 },
    0.16,
    signFont('rounded', 22),
    colors.ink,
    6.2,
  );
  if (!flavour.alcoholFree) return;
  disc(ctx, c.x + 5.4, c.y + 2.6, 2.3, colors.mint);
  lettering(
    ctx,
    '0%',
    { x: c.x + 5.4, y: c.y + 2.7 },
    0.12,
    signFont('rounded', 22),
    colors.ink,
    3.6,
  );
}

/** Cauldron `n` with its fire and its wine, livelier and glowing when `hovered`. */
export function cauldron(ctx: Ctx, n: number, time: number, hovered: boolean) {
  const c = rimOf(n);
  shadow(ctx, c.x + 3, c.y + DEPTH + 3, 22);
  fire(ctx, c, time);
  ctx.fillStyle = colors.ink;
  ctx.beginPath();
  ctx.ellipse(c.x, c.y, RIM, DEPTH, 0, 0, Math.PI);
  ctx.fill();
  oval(ctx, c.x - RIM * 0.45, c.y + DEPTH * 0.35, RIM * 0.28, DEPTH * 0.4, colors.mountain, 0.6);
  oval(ctx, c.x + RIM * 0.5, c.y + DEPTH * 0.3, RIM * 0.35, DEPTH * 0.5, colors.night, 0.5);
  oval(ctx, c.x, c.y, RIM + 0.8, 3.9, colors.mountain);
  oval(ctx, c.x + 0.3, c.y + 0.3, RIM + 0.2, 3.3, colors.ink);
  const wine = flavourOf(n).colour;
  oval(ctx, c.x, c.y + 0.4, RIM - 0.7, 2.7, wine);
  oval(ctx, c.x - 2, c.y, RIM * 0.45, 1, colors.glow, hovered ? 0.55 : 0.3);
  bubbles(ctx, c, time, hovered ? 1 : 0);
  tag(ctx, c, n);
  if (hovered) glow(ctx, c.x, c.y, 8, 0.6);
}

/** The spices and fruit a cat tips in, `t` of the way through pouring: cinnamon, orange and star anise. */
export function pouring(ctx: Ctx, n: number, t: number) {
  const c = rimOf(n);
  for (let k = 0; k < 4; k++) {
    const s = t * 1.5 - k * 0.17;
    if (s < 0 || s > 1) continue;
    const x = c.x + 4 - s * 3 + k * 0.4;
    const y = c.y - 13 + s * s * 13;
    const turn = s * 4 + k;
    if (k % 3 === 0) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(turn);
      ctx.fillStyle = colors.gingerbread;
      ctx.fillRect(-0.5, -1.9, 1, 3.8);
      ctx.fillStyle = colors.cocoa;
      ctx.fillRect(-0.15, -1.9, 0.3, 3.8);
      ctx.restore();
    } else if (k % 3 === 1) {
      disc(ctx, x, y, 1.3, colors.gingerbread);
      disc(ctx, x, y, 0.95, colors.gold);
    } else star(ctx, x, y, 1.3, colors.cocoa, turn, 8);
    if (s > 0.85)
      oval(
        ctx,
        c.x + 2 - k,
        c.y + 0.3,
        1 + (s - 0.85) * 12,
        0.5 + (s - 0.85) * 4,
        colors.cream,
        0.5,
      );
  }
}

/** The steam over cauldron `n`, `strength` from a wisp to a billow, swirling round when `swirl`. */
export function steam(ctx: Ctx, n: number, time: number, strength: number, swirl: boolean) {
  const c = rimOf(n);
  for (let k = 0; k < 6; k++) {
    const p = (time / 2_800 + k / 6 + n * 0.21) % 1;
    // Each puff leans out to one side as it rises, so the steam parts round the cat's face.
    const side = k % 2 ? 1 : -1;
    const sway = side * p * (6 + p * 6) + Math.sin(p * 5 + k + n) * 1.2;
    const spin = time / 380 + k * 1.05;
    const x = swirl ? c.x + Math.cos(spin) * (2 + p * 6) : c.x + sway;
    const y = c.y - 1 - p * (swirl ? 18 : 26) + (swirl ? Math.sin(spin) * 2 : 0);
    const fade = Math.min(1, p * 4) * (1 - p);
    disc(ctx, x, y, 1 + p * 3, colors.snowLit, (swirl ? 0.55 : 0.4) * strength * fade);
  }
}
