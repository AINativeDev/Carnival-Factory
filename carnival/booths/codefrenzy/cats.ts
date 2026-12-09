/**
 * The three cats who run the station, one behind each cauldron, in their
 * Christmas sweaters: their tails, bodies and heads stand behind the pots, and
 * their paws reach over them to tip in spices, stir with a ladle, sniff the
 * steam and lift a mug to serve.
 */
import { theme } from '../../../src/northpole/theme';
import type { Brewing } from './brew';
import { type Ctx, disc, face, heart, line, oval, star } from './brushes';
import { catHead, type CatLook } from './cat-face';
import { flavourOf } from './menu';
import { mug } from './mug';
import type { Spot } from './stand';

const { colors } = theme;

/** A cat's fur, markings and eyes, and its sweater with the colour of its knitted band. */
interface Cat extends CatLook {
  sweater: string;
  band: string;
}

/** The ginger tabby in the red sweater, by the first cauldron. */
const GINGER: Cat = {
  fur: colors.gingerbread,
  patch: colors.wood,
  eyes: colors.mint,
  marks: 'tabby',
  sweater: colors.berry,
  band: colors.snow,
};

/** All three cats, left to right. */
const CATS: readonly Cat[] = [
  GINGER,
  {
    fur: colors.cream,
    patch: colors.gingerbread,
    eyes: colors.aurora,
    marks: 'patch',
    sweater: colors.pine,
    band: colors.berry,
  },
  {
    fur: colors.muted,
    patch: colors.mountain,
    eyes: colors.gold,
    marks: 'muzzle',
    sweater: colors.violet,
    band: colors.gold,
  },
];

/** Cat `n`, or the first for a number with no cat. */
const catOf = (n: number) => CATS.at(n) ?? GINGER;

/** What a cat is doing this frame: its loop's stage, how far through it, and whether it's pleased. */
export interface Pose extends Brewing {
  happy: boolean;
  /** A mix-up served from this cat's cauldron, for a puzzled look. */
  puzzled: boolean;
}

/** Where cat `n` behind the pot whose rim is at `rim` stands, bobbing gently from `time`. */
function standOf(rim: Spot, n: number, time: number): Spot {
  return { x: rim.x, y: rim.y - 1 + Math.sin(time / 640 + n * 2) * 0.5 };
}

/** The knitted sweater: its body, a zigzag band, little snowflakes and a ribbed collar. */
function sweater(ctx: Ctx, at: Spot, cat: Cat) {
  ctx.fillStyle = cat.sweater;
  ctx.beginPath();
  ctx.roundRect(at.x - 6.8, at.y - 16, 13.6, 17, [5, 5, 1, 1]);
  ctx.fill();
  oval(ctx, at.x + 3.6, at.y - 7, 3, 8, colors.shadow, 0.22);
  const band: Spot[] = [{ x: at.x - 6.8, y: at.y - 10.5 }];
  for (let k = 0; k <= 8; k++)
    band.push({ x: at.x - 6.8 + k * 1.7, y: at.y - (k % 2 ? 8.8 : 10.5) });
  band.push({ x: at.x + 6.8, y: at.y - 7.6 }, { x: at.x - 6.8, y: at.y - 7.6 });
  face(ctx, cat.band, band);
  for (const dx of [-3.6, 0, 3.6]) star(ctx, at.x + dx, at.y - 4.2, 0.9, colors.snow, 0, 6);
  oval(ctx, at.x, at.y - 15.6, 4.2, 1.6, cat.band);
}

/** The cat's tail curling up behind it, swaying slowly. */
function tail(ctx: Ctx, at: Spot, fur: string, time: number, n: number) {
  const sway = Math.sin(time / 900 + n * 1.3) * 2.4;
  ctx.strokeStyle = fur;
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(at.x + 4, at.y - 3);
  ctx.quadraticCurveTo(at.x + 13, at.y - 4, at.x + 11 + sway, at.y - 15);
  ctx.stroke();
}

/** A Santa hat with a snowy pom-pom, for the middle cat. */
function hat(ctx: Ctx, head: Spot, time: number) {
  const flop = Math.sin(time / 700) * 0.8;
  face(ctx, colors.berry, [
    { x: head.x - 4.6, y: head.y - 5.6 },
    { x: head.x + 3.6, y: head.y - 6.4 },
    { x: head.x + 6 + flop, y: head.y - 12.5 },
  ]);
  oval(ctx, head.x - 0.5, head.y - 5.8, 4.8, 1.3, colors.snow);
  disc(ctx, head.x + 6.2 + flop, head.y - 12.6, 1.4, colors.snow);
}

/** Cat `n`'s tail, body and head, behind its pot, eyes on `look`. */
export function catBehind(ctx: Ctx, n: number, rim: Spot, pose: Pose, look: Spot, time: number) {
  const cat = catOf(n);
  const at = standOf(rim, n, time);
  tail(ctx, at, cat.fur, time, n);
  sweater(ctx, at, cat);
  const sniffing = pose.stage === 'steam';
  const tilt = sniffing ? Math.sin(pose.t * Math.PI) * 0.12 : Math.sin(time / 1_300 + n) * 0.05;
  const head = { x: at.x, y: at.y - 22 };
  ctx.save();
  ctx.translate(head.x, head.y + 6);
  ctx.rotate(tilt);
  ctx.translate(-head.x, -head.y - 6);
  catHead(ctx, head, cat, look, pose.happy || sniffing, time, n);
  if (n === 1) hat(ctx, head, time);
  ctx.restore();
  if (pose.puzzled) {
    oval(ctx, head.x + 8, head.y - 4, 0.9, 1.3, colors.ice);
    face(ctx, colors.ice, [
      { x: head.x + 7.2, y: head.y - 4.2 },
      { x: head.x + 8, y: head.y - 6.4 },
      { x: head.x + 8.8, y: head.y - 4.2 },
    ]);
  }
}

/** A paw at the end of a sweater sleeve from `shoulder` to `paw`. */
function arm(ctx: Ctx, shoulder: Spot, paw: Spot, cat: Cat) {
  line(ctx, shoulder, paw, 3, cat.sweater);
  disc(ctx, paw.x, paw.y, 1.6, cat.fur);
}

/** Cat `n`'s paws over its pot, and whatever they hold: a bowl of spices, a ladle or a mug. */
export function catPaws(ctx: Ctx, n: number, rim: Spot, pose: Pose, time: number) {
  const cat = catOf(n);
  const at = standOf(rim, n, time);
  const left = { x: at.x - 5.6, y: at.y - 12 };
  const right = { x: at.x + 5.6, y: at.y - 12 };
  const { stage, t } = pose;
  if (stage === 'pour') {
    const paw = { x: at.x + 5, y: at.y - 13.5 };
    arm(ctx, right, paw, cat);
    // A wooden bowl of spices, tipped towards the pot as it empties.
    ctx.save();
    ctx.translate(paw.x - 0.4, paw.y - 1.4);
    ctx.rotate(-0.5 - t * 0.6);
    ctx.fillStyle = colors.wood;
    ctx.beginPath();
    ctx.arc(0, 0, 2.6, 0, Math.PI);
    ctx.fill();
    oval(ctx, 0, 0, 2.6, 0.8, colors.gingerbread);
    ctx.restore();
    arm(ctx, left, { x: at.x - 6.8, y: at.y }, cat);
  } else if (stage === 'stir') {
    const a = t * Math.PI * 4;
    const paw = { x: at.x + 1.5 + Math.cos(a) * 3, y: at.y - 5 + Math.sin(a) * 0.9 };
    line(
      ctx,
      { x: paw.x + 0.6, y: paw.y - 2.6 },
      { x: paw.x - 1.2, y: at.y + 1.4 },
      0.9,
      colors.wood,
    );
    arm(ctx, right, paw, cat);
    arm(ctx, left, { x: at.x - 6.8, y: at.y }, cat);
  } else if (stage === 'steam') {
    arm(ctx, left, { x: at.x - 4.4, y: at.y - 16.5 }, cat);
    arm(ctx, right, { x: at.x + 4.4, y: at.y - 16.5 }, cat);
  } else {
    const lift = Math.sin(Math.min(1, t * 2) * Math.PI * 0.5) * 6;
    const paw = { x: at.x + 8, y: at.y - 11 - lift };
    arm(ctx, right, paw, cat);
    mug(ctx, { x: paw.x + 0.2, y: paw.y - 4.2 }, flavourOf(n).colour, time);
    arm(ctx, left, { x: at.x - 8.5, y: at.y - 15 - Math.abs(Math.sin(time / 260)) * 1.5 }, cat);
    if (pose.happy) heart(ctx, paw.x - 2, paw.y - 9 - t * 4, 1.2, colors.berry, 1 - t);
  }
}
