import { pine, type Point, scene } from '../../../src/northpole/diorama';
import type { NorthPoleSquare } from '../../../src/northpole/square';
import type { Ctx } from './brushes';
import { appleUnder, applePoints, cartMiddle, cartScale } from './apples';
import { cartTop } from './awning';
import { cartBody } from './cart';
import { elves } from './elves';
import { apples, hoveredSpell } from './fruit';
import { advance, type Game, newGame, party } from './game';
import { cartAt } from './hops';
import { hud } from './hud';
import { bursts, motes, puff } from './magic';
import { showOff } from './show-off';

let game: Game | undefined;

/** Paints part of the cart shrunk round `middle` to `scale`, as it is in its puff. */
function shrunk(ctx: Ctx, middle: Point, scale: number, paint: () => void) {
  ctx.save();
  ctx.translate(middle.x, middle.y);
  ctx.scale(scale, scale);
  ctx.translate(-middle.x, -middle.y);
  paint();
  ctx.restore();
}

/**
 * A candy-cane cart of magical toffee apples that puffs away and pops up all
 * over its patch of snow: tap an apple to let its feel-good spell out and set
 * the elves partying, and cast as many as you can in a round.
 */
const booth: NorthPoleSquare = {
  id: 'esdaniel',
  name: 'Magical Toffee Apples',
  description:
    'A magic cart of toffee apples that pops up all over: tap one to cast its feel-good spell.',
  stall: { shape: 'stall', roof: 'berry', trim: 'snow' },
  draw(ctx, size, time, pointer) {
    game = advance(game ?? newGame(time), time, pointer, size);
    const now = game;
    const place = cartAt(now.hops, time);
    const points = applePoints(place, time);
    const here = pointer ? { x: (pointer.x * 100) / size, y: (pointer.y * 100) / size } : undefined;
    const hovered =
      here && place.scale >= 1 && now.phase !== 'over' ? appleUnder(points, here) : undefined;
    const middle = cartMiddle(place);
    const resting = now.phase === 'rest' ? showOff(time, points) : undefined;
    const casts = resting ? [...now.casts, resting] : now.casts;
    const partying = party({ ...now, casts }, time);

    scene(ctx, size, time, (c) => {
      pine(c, 12, 58, 16);
      pine(c, 87, 60, 14);
      pine(c, 20, 52, 11);
      shrunk(c, middle, cartScale(place), () => {
        cartBody(c, place.spot, time);
      });
      apples(c, points, now, time, hovered, cartScale(place));
      shrunk(c, middle, cartScale(place), () => {
        cartTop(c, place.spot, time);
      });
      hoveredSpell(c, points, now, time, hovered);
      puff(c, middle, place.scale, time);
      elves(c, time, partying);
      motes(c, time);
      bursts(c, casts, time);
      hud(c, now, time);
    });
  },
};

export default booth;
