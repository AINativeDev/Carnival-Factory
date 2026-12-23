/**
 * The two who keep the shop: an eccentric traveler in a winter cloak and a
 * tall goggled hat, who sways as they tend the stall and throws up an arm in
 * delight at each summoning, and a tiny floating ghost companion who drifts
 * after the pointer and loops for joy. Both watch the pointer as it moves.
 */
import { type Point, shadow } from '../../../src/northpole/diorama';
import { theme } from '../../../src/northpole/theme';
import { blob, type Ctx, disc, face, halo, line, pts } from './brushes';

const { colors } = theme;

/** Where the traveler stands on the snow. */
const TRAVELER: Point = { x: 27, y: 66 };
/** Where the ghost floats when the pointer is away. */
const GHOST: Point = { x: 79, y: 56 };

/** How far (up to `most`) eyes at `from` shift towards `look`, so a face watches the pointer. */
export function gaze(from: Point, look: Point | undefined, most: number): Point {
  if (!look) return { x: 0, y: 0 };
  const dx = look.x - from.x;
  const dy = look.y - from.y;
  const far = Math.hypot(dx, dy) || 1;
  return { x: (dx / far) * most, y: (dy / far) * most };
}

/** How delighted someone is `since` ms after a summoning: 1 at once, fading to 0 over a second and a half. */
export function delight(since: number | undefined): number {
  if (since === undefined || since < 0) return 0;
  return Math.max(0, 1 - since / 1_500);
}

/** The traveler, swaying gently; `joy` from 0 to 1 raises their arm towards the crystal. */
export function traveler(ctx: Ctx, time: number, look: Point | undefined, joy: number) {
  const sway = Math.sin(time / 1_400) * 0.6;
  const { x, y } = { x: TRAVELER.x + sway, y: TRAVELER.y };
  shadow(ctx, TRAVELER.x + 1, y, 11);
  // The winter cloak, lit on the left, with a fur hem and a gold clasp.
  face(ctx, colors.mountain, pts(x - 2.2, y - 14, x + 2.2, y - 14, x + 5, y, x - 5, y));
  face(ctx, colors.mountainFar, pts(x - 2.2, y - 14, x - 0.2, y - 14, x - 1.5, y, x - 5, y));
  face(ctx, colors.shadow, pts(x + 1, y - 13, x + 2.2, y - 14, x + 5, y, x + 2.5, y), 0.35);
  blob(ctx, x, y - 0.4, 5.2, 1.1, colors.snow);
  // The arm: resting on the stall's side, or raised in delight.
  const reach = -0.9 + joy * 1.8 + Math.sin(time / 900) * 0.15;
  const shoulder = { x: x + 1.8, y: y - 12 };
  const hand = { x: shoulder.x + Math.cos(reach) * 6, y: shoulder.y - Math.sin(reach) * 6 };
  line(ctx, shoulder, hand, colors.mountainFar, 1.8);
  disc(ctx, hand.x, hand.y, 0.9, colors.cream);
  // A long mint scarf, its end lifting in the breeze.
  face(
    ctx,
    colors.mint,
    pts(x - 2.6, y - 14.6, x + 2.6, y - 14.6, x + 2.4, y - 13.2, x - 2.4, y - 13.2),
  );
  const flutter = Math.sin(time / 500) * 1.2;
  face(
    ctx,
    colors.mint,
    pts(x - 1.8, y - 13.6, x - 0.6, y - 13.6, x - 2.6 + flutter, y - 8, x - 3.8 + flutter, y - 8.4),
  );
  disc(ctx, x + 1.2, y - 12, 0.6, colors.gold);
  // The head, in a fur-trimmed hood, watching the pointer.
  const head = { x, y: y - 17 };
  disc(ctx, head.x, head.y, 3.4, colors.snow);
  disc(ctx, head.x, head.y + 0.2, 2.6, colors.cream);
  face(
    ctx,
    colors.horizon,
    pts(head.x + 0.6, head.y - 2.4, head.x + 2.6, head.y, head.x + 0.6, head.y + 2.6),
    0.6,
  );
  const eyes = gaze(head, look, 0.6);
  disc(ctx, head.x - 0.9 + eyes.x, head.y + eyes.y, 0.38, colors.ink);
  disc(ctx, head.x + 0.9 + eyes.x, head.y + eyes.y, 0.38, colors.ink);
  blob(ctx, head.x, head.y + 1.5, 0.9, 0.35, colors.berry, 0.6);
  // A tall, slightly crooked hat with brass goggles on its band.
  const tilt = 0.6 + sway * 0.3;
  face(
    ctx,
    colors.dusk,
    pts(
      head.x - 4,
      head.y - 2.6,
      head.x + 4,
      head.y - 2.6,
      head.x + 3.8,
      head.y - 1.8,
      head.x - 3.8,
      head.y - 1.8,
    ),
  );
  face(
    ctx,
    colors.night,
    pts(
      head.x - 2.4,
      head.y - 2.6,
      head.x + 2.4,
      head.y - 2.6,
      head.x + 2.2 + tilt,
      head.y - 9,
      head.x - 2 + tilt,
      head.y - 9.3,
    ),
  );
  face(
    ctx,
    colors.violet,
    pts(
      head.x - 2.4,
      head.y - 3.8,
      head.x + 2.4,
      head.y - 3.8,
      head.x + 2.35,
      head.y - 4.8,
      head.x - 2.35,
      head.y - 4.8,
    ),
    0.9,
  );
  disc(ctx, head.x - 0.9, head.y - 4.3, 0.9, colors.gold);
  disc(ctx, head.x + 1, head.y - 4.3, 0.9, colors.gold);
  disc(ctx, head.x - 0.9, head.y - 4.3, 0.5, colors.mint);
  disc(ctx, head.x + 1, head.y - 4.3, 0.5, colors.mint);
}

/** Where the ghost floats at `time`: bobbing, drifting a little after the pointer, looping for `joy`. */
export function ghostAt(time: number, look: Point | undefined, joy: number): Point {
  const drift = gaze(GHOST, look, 6);
  const loop = joy * Math.PI * 2;
  return {
    x: GHOST.x + drift.x + Math.sin(time / 1_700) * 1.5 + Math.sin(loop) * 4 * joy,
    y: GHOST.y + drift.y + Math.sin(time / 800) * 1.4 - (1 - Math.cos(loop)) * 2.5 * joy,
  };
}

/** The tiny ghost companion at `at`, glowing softly mint, its wavy hem rippling and its eyes on the pointer. */
export function ghost(ctx: Ctx, at: Point, time: number, look: Point | undefined) {
  halo(ctx, at.x, at.y, 7, colors.mint, 0.8);
  ctx.fillStyle = colors.snow;
  ctx.globalAlpha = 0.92;
  ctx.beginPath();
  ctx.moveTo(at.x - 3, at.y + 3);
  ctx.lineTo(at.x - 3, at.y);
  ctx.arc(at.x, at.y, 3, Math.PI, 0);
  ctx.lineTo(at.x + 3, at.y + 3);
  for (let k = 0; k < 4; k++) {
    const wave = Math.sin(time / 250 + k) * 0.5;
    const x0 = at.x + 3 - k * 1.5;
    ctx.quadraticCurveTo(x0 - 0.75, at.y + 4.4 + wave, x0 - 1.5, at.y + 3);
  }
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;
  face(
    ctx,
    colors.snowShade,
    pts(at.x + 1.2, at.y - 2.6, at.x + 3, at.y, at.x + 3, at.y + 3, at.x + 1.6, at.y + 3),
    0.6,
  );
  const eyes = gaze(at, look, 0.5);
  blob(ctx, at.x - 1 + eyes.x, at.y - 0.3 + eyes.y, 0.45, 0.6, colors.ink);
  blob(ctx, at.x + 1 + eyes.x, at.y - 0.3 + eyes.y, 0.45, 0.6, colors.ink);
  disc(ctx, at.x - 1.8, at.y + 0.8, 0.45, colors.berry, 0.35);
  disc(ctx, at.x + 1.8, at.y + 0.8, 0.45, colors.berry, 0.35);
}
