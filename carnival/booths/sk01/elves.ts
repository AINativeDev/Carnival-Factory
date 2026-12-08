/**
 * The elves at the booth: the barista beside the machine, who watches the
 * pointer, waves to passers-by and cheers a perfect pour, and the customers
 * queueing in front for their cups, bobbing on their toes in the cold.
 */
import { iso, shadow } from '../../../src/northpole/diorama';
import { theme } from '../../../src/northpole/theme';
import { type Ctx, dot, poly } from './brush';
import type { Game } from './pour';

const { colors } = theme;

/** One elf: where they stand, how big, their coat and cap, where they look and their arms. */
interface Elf {
  x: number;
  y: number;
  scale: number;
  coat: string;
  cap: string;
  /** Where the eyes look, from -1 (left) to 1 (right), and -1 (up) to 1 (down). */
  look: { x: number; y: number };
  /** Each arm from 0, down at the side, to 1, raised high. */
  left: number;
  right: number;
  happy: boolean;
}

/** An arm from the shoulder at (x, y), raised by `lift` from 0 to 1, out towards `side`. */
function arm(ctx: Ctx, x: number, y: number, lift: number, side: number, coat: string) {
  const angle = Math.PI / 2 - side * (0.25 + lift * 2.3);
  const hand = { x: x + Math.cos(angle) * 4.2, y: y + Math.sin(angle) * 4.2 };
  ctx.strokeStyle = coat;
  ctx.lineWidth = 1.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(hand.x, hand.y);
  ctx.stroke();
  dot(ctx, hand.x, hand.y, 0.9, colors.berry);
}

/** An elf in their coat, apron and pointed cap, drawn at (x, y) about 18 units tall at scale 1. */
function elf(ctx: Ctx, who: Elf) {
  const { x, y, scale, coat, cap, look } = who;
  shadow(ctx, x + 1, y + 0.4, 9 * scale);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  // Boots and the coat, lit on its left.
  dot(ctx, -1.4, -0.6, 1.1, colors.ink);
  dot(ctx, 1.4, -0.6, 1.1, colors.ink);
  poly(ctx, coat, [
    { x: -3.4, y: -1.2 },
    { x: 3.4, y: -1.2 },
    { x: 2.2, y: -9 },
    { x: -2.2, y: -9 },
  ]);
  // The coat's right half, turned from the light.
  poly(
    ctx,
    colors.shadow,
    [
      { x: 0.3, y: -1.2 },
      { x: 3.4, y: -1.2 },
      { x: 2.2, y: -9 },
      { x: 0.3, y: -9 },
    ],
    0.25,
  );
  poly(ctx, colors.cream, [
    { x: -1.8, y: -1.6 },
    { x: 1.8, y: -1.6 },
    { x: 1.2, y: -6.5 },
    { x: -1.2, y: -6.5 },
  ]);
  dot(ctx, 0, -4.5, 0.8, colors.cocoa);
  arm(ctx, -2, -8.2, who.left, -1, coat);
  arm(ctx, 2, -8.2, who.right, 1, coat);
  // The head, ears, eyes that follow `look`, and a smile.
  poly(ctx, colors.horizon, [
    { x: -2.6, y: -12 },
    { x: -4.6, y: -13.6 },
    { x: -2.4, y: -13.2 },
  ]);
  poly(ctx, colors.horizon, [
    { x: 2.6, y: -12 },
    { x: 4.6, y: -13.6 },
    { x: 2.4, y: -13.2 },
  ]);
  dot(ctx, 0, -12.2, 3, colors.horizon);
  dot(ctx, -1.7, -11.2, 0.7, colors.berry, 0.35);
  dot(ctx, 1.7, -11.2, 0.7, colors.berry, 0.35);
  for (const side of [-1, 1])
    dot(ctx, side * 1.1 + look.x * 0.5, -12.7 + look.y * 0.4, 0.42, colors.ink);
  ctx.strokeStyle = colors.ink;
  ctx.lineWidth = 0.35;
  ctx.beginPath();
  ctx.arc(0, -11.4, who.happy ? 1.1 : 0.7, 0.2, Math.PI - 0.2);
  ctx.stroke();
  // The cap, its fur band and its bobble.
  poly(ctx, cap, [
    { x: -3, y: -14 },
    { x: 3, y: -14 },
    { x: -1.8, y: -20 },
  ]);
  ctx.fillStyle = colors.snowLit;
  ctx.fillRect(-3.2, -14.6, 6.4, 1.3);
  dot(ctx, -1.9, -20.2, 0.9, colors.snowLit);
  ctx.restore();
}

/** Where the barista stands, beside the machine, and the customers in front of it. */
const BARISTA = iso(-19, 5);
const QUEUE = [iso(15, 4), iso(19, 9)];

/** How the pointer lies from (x, y), as an elf's look: each way from -1 to 1. */
export function lookAt(x: number, y: number, pointer: { x: number; y: number } | undefined) {
  if (!pointer) return { x: 0, y: 0 };
  const dx = pointer.x - x;
  const dy = pointer.y - y;
  const reach = Math.max(1, Math.hypot(dx, dy));
  return { x: dx / reach, y: dy / reach };
}

/** How high the barista's arms are at `time`: a wave now and then, and both up after a fine pour. */
export function baristaArms(game: Game, time: number) {
  const since = game.stoppedAt === null ? Infinity : time - game.stoppedAt;
  const cheer = since < 1_000 && (game.verdict === 'perfect' || game.verdict === 'great');
  if (cheer) return { left: 0.8 + 0.2 * Math.sin(since / 80), right: 0.9, happy: true };
  const wave = Math.max(0, Math.sin(time / 900)) ** 8;
  return {
    left: 0.1,
    right: 0.15 + wave * 0.8 * (0.8 + 0.2 * Math.sin(time / 90)),
    happy: wave > 0.2,
  };
}

/** The barista and the queue, as the game has them at `time`, looking at `pointer` (in units). */
export function elves(
  ctx: Ctx,
  game: Game,
  time: number,
  pointer: { x: number; y: number } | undefined,
) {
  QUEUE.forEach((spot, n) => {
    const hop = Math.abs(Math.sin(time / 380 + n * 1.7)) * 0.8;
    const look = pointer ? lookAt(spot.x, spot.y - 12, pointer) : { x: -0.8, y: -0.3 };
    const coat = n ? colors.violet : colors.pine;
    const cap = n ? colors.gold : colors.berry;
    elf(ctx, {
      x: spot.x,
      y: spot.y - hop,
      scale: 0.8,
      coat,
      cap,
      look,
      left: 0.05,
      right: 0.3 + n * 0.2,
      happy: true,
    });
  });
  const bob = Math.sin(time / 600) * 0.4;
  const arms = baristaArms(game, time);
  const look = lookAt(BARISTA.x, BARISTA.y - 14, pointer);
  elf(ctx, {
    x: BARISTA.x,
    y: BARISTA.y + bob,
    scale: 1.15,
    coat: colors.berry,
    cap: colors.pine,
    look,
    ...arms,
  });
}
