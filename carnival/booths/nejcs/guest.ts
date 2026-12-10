/**
 * The guest at the counter: a little elf with a speech bubble showing the
 * colour of candy apple they want. Their eyes follow the pointer, they hop and
 * hold their apple up high when it reaches them, and shake their head at the
 * wrong colour.
 */
import { type Point, shadow } from '../../../src/northpole/diorama';
import { theme } from '../../../src/northpole/theme';
import { type Ctx, disc, face } from './brushes';
import { apple } from './candy';
import type { AppleColour } from './orchard';

const { colors } = theme;

/** Where the guest stands on the snow, before the counter's front left corner. */
const FEET: Point = { x: 27, y: 75 };
/** How much bigger than the map's elves the guest is drawn, so their order reads. */
const SCALE = 1.35;
/** Where a candy apple is handed to the guest. */
export const GUEST_HAND: Point = { x: FEET.x + 3.4 * SCALE, y: FEET.y - 9 * SCALE };
/** The hats the guests wear, one after another as each is served. */
const HATS = [colors.mint, colors.violet, colors.berry] as const;

/** What the guest is doing this frame. */
export interface GuestMood {
  wants: AppleColour;
  /** From 0 to 1: how hard they're cheering for the apple they just got. */
  cheer: number;
  /** From 0 to 1: how hard they're shaking their head at the wrong colour. */
  grumble: number;
  /** Which guest this is, so each new one wears a new hat. */
  served: number;
  holding: AppleColour | undefined;
}

/** The speech bubble over the guest, with an apple in the colour they want. */
function bubble(ctx: Ctx, wants: AppleColour, time: number) {
  const x = FEET.x - 8;
  const y = FEET.y - 22 + 0.5 * Math.sin(time / 600);
  ctx.fillStyle = colors.cream;
  ctx.beginPath();
  ctx.roundRect(x - 5, y - 5, 10, 9, 3);
  ctx.moveTo(x + 2, y + 3.5);
  ctx.lineTo(x + 6, y + 7);
  ctx.lineTo(x + 4.5, y + 3);
  ctx.fill();
  apple(ctx, x, y + 0.3, 2.6, wants, time);
}

/** The elf, lifted `lift` off the snow, eyes turned towards `look`. */
function elf(ctx: Ctx, mood: GuestMood, lift: number, look: number, time: number) {
  const shake = mood.grumble * Math.sin(time / 60) * 0.6;
  const feet = -lift;
  disc(ctx, -0.9, feet - 0.4, 0.7, colors.cocoa);
  disc(ctx, 0.9, feet - 0.4, 0.7, colors.cocoa);
  face(ctx, colors.pine, [
    { x: -2.4, y: feet - 1 },
    { x: 0, y: feet - 6.6 },
    { x: 0, y: feet - 1 },
  ]);
  face(ctx, colors.pineDark, [
    { x: 2.4, y: feet - 1 },
    { x: 0, y: feet - 6.6 },
    { x: 0, y: feet - 1 },
  ]);
  ctx.fillStyle = colors.gold;
  ctx.fillRect(-1.6, feet - 3, 3.2, 0.5);
  // The near arm reaches up for the apple; the other waves when they cheer.
  ctx.strokeStyle = colors.pine;
  ctx.lineWidth = 0.8;
  ctx.lineCap = 'round';
  const reach = 0.4 + 0.6 * mood.cheer;
  ctx.beginPath();
  ctx.moveTo(0.9, feet - 4.6);
  ctx.lineTo(2.8, feet - 4.6 - 3 * reach);
  ctx.moveTo(-0.9, feet - 4.6);
  ctx.lineTo(-2.6, feet - 3 - 3.6 * mood.cheer * (1 + 0.3 * Math.sin(time / 150)));
  ctx.stroke();
  const head = { x: shake, y: feet - 7.6 };
  disc(ctx, head.x, head.y, 1.7, colors.cream);
  disc(ctx, head.x - 0.55 + look, head.y - 0.2, 0.24, colors.ink);
  disc(ctx, head.x + 0.55 + look, head.y - 0.2, 0.24, colors.ink);
  disc(ctx, head.x - 1, head.y + 0.6, 0.38, colors.horizon, 0.7);
  ctx.strokeStyle = colors.ink;
  ctx.lineWidth = 0.22;
  ctx.beginPath();
  // A smile, or a little frown at the wrong colour.
  if (mood.grumble > 0) ctx.arc(head.x, head.y + 1.3, 0.55, Math.PI * 1.15, Math.PI * 1.85);
  else ctx.arc(head.x, head.y + 0.4, 0.6, Math.PI * 0.15, Math.PI * 0.85);
  ctx.stroke();
  const hat = HATS[mood.served % HATS.length] ?? colors.mint;
  face(ctx, hat, [
    { x: head.x - 1.9, y: head.y - 0.7 },
    { x: head.x + 1.9, y: head.y - 0.7 },
    { x: head.x + 2.8, y: head.y - 3.9 },
  ]);
  disc(ctx, head.x + 2.8, head.y - 3.9, 0.6, colors.snow);
}

/** The guest and their order at `time`, eyes on the pointer at `pointer` when it's over the booth. */
export function guest(ctx: Ctx, mood: GuestMood, time: number, pointer?: Point) {
  const lift =
    Math.abs(Math.sin(time / 700)) * 0.5 + Math.abs(Math.sin(time / 170)) * 2.5 * mood.cheer;
  const look = pointer ? Math.max(-0.35, Math.min(0.35, (pointer.x - FEET.x) / 40)) : 0;
  shadow(ctx, FEET.x, FEET.y, 7 - lift * 0.4);
  ctx.save();
  ctx.translate(FEET.x, FEET.y);
  ctx.scale(SCALE, SCALE);
  elf(ctx, mood, lift / SCALE, look, time);
  ctx.restore();
  if (mood.holding)
    apple(
      ctx,
      GUEST_HAND.x,
      GUEST_HAND.y - lift - 4 * mood.cheer,
      2.2,
      mood.holding,
      time,
      1,
      true,
    );
  bubble(ctx, mood.wants, time);
}
