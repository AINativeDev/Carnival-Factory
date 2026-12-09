import { pine, scene } from '../../../src/northpole/diorama';
import type { NorthPoleSquare } from '../../../src/northpole/square';
import { air } from './air';
import { brewAt, steamOf } from './brew';
import { cabin } from './cabin';
import { cauldron, pouring, rimOf, steam } from './cauldrons';
import { catBehind, catPaws, type Pose } from './cats';
import { advance, busyCat, type Game, latestServe, newGame, orderOf } from './game';
import { hud } from './hud';
import { menuBoard } from './menu-board';
import { cauldronUnder, type Spot } from './stand';

let game: Game | undefined;

/** The cauldrons from the back of the slab to the front, so the nearer cat stands over the farther. */
const BACK_TO_FRONT = [0, 2, 1];

/** Where cat `n`'s eyes turn: towards the pointer when it's over the square, else idly round the scene. */
function lookOf(n: number, here: Spot | undefined, time: number): Spot {
  const rim = rimOf(n);
  if (!here) return { x: Math.sin(time / 1_700 + n * 2), y: Math.sin(time / 2_300 + n) * 0.4 };
  const dx = here.x - rim.x;
  const dy = here.y - (rim.y - 22);
  const far = Math.max(1, Math.hypot(dx, dy));
  return { x: dx / far, y: dy / far };
}

/** What cat `n` is doing: serving a tap on its cauldron, or else wherever its loop has reached. */
function poseOf(now: Game, n: number, time: number, hovered: number | undefined): Pose {
  const busy = busyCat(now, n, time);
  const last = latestServe(now, n);
  if (busy === undefined) return { ...brewAt(time, n), happy: hovered === n, puzzled: false };
  const right = last?.right ?? true;
  return { stage: 'serve', t: busy, happy: right, puzzled: !right };
}

/**
 * The Mulled Wine Station: a log cabin strung with Christmas lights where three
 * big-eyed cats in Christmas sweaters brew mulled wine in big cauldrons on a
 * loop, pouring in spices, stirring, sniffing the steam and serving mugs. Tap
 * the cauldron each order asks for to help them serve as many as you can.
 */
const booth: NorthPoleSquare = {
  id: 'codefrenzy',
  name: 'Mulled Wine Station',
  description:
    'Big-eyed cats in Christmas sweaters brew three mulled wines, one alcohol-free: tap a cauldron to serve the orders.',
  stall: { shape: 'cabin', roof: 'berry', trim: 'gold' },
  draw(ctx, size, time, pointer) {
    game = advance(game ?? newGame(time), time, pointer, size);
    const now = game;
    const here = pointer ? { x: (pointer.x * 100) / size, y: (pointer.y * 100) / size } : undefined;
    const hovered = here && now.phase !== 'over' ? cauldronUnder(here) : undefined;
    const wanted = now.phase === 'playing' ? orderOf(now.orders) : undefined;

    scene(ctx, size, time, (c) => {
      pine(c, 90, 62, 20);
      pine(c, 84, 70, 12);
      cabin(c, time);
      menuBoard(c, time, wanted);
      for (const n of BACK_TO_FRONT) {
        const pose = poseOf(now, n, time, hovered);
        const rim = rimOf(n);
        catBehind(c, n, rim, pose, lookOf(n, here, time), time);
        cauldron(c, n, time, hovered === n);
        if (pose.stage === 'pour') pouring(c, n, pose.t);
        catPaws(c, n, rim, pose, time);
      }
      for (const n of BACK_TO_FRONT) {
        const pose = poseOf(now, n, time, hovered);
        steam(c, n, time, hovered === n ? 1 : steamOf(pose), hovered === n);
      }
      air(c, time);
      hud(c, now, time);
    });
  },
};

export default booth;
