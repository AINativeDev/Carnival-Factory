import { scene } from '../../../src/northpole/diorama';
import type { NorthPoleSquare } from '../../../src/northpole/square';
import { delight, ghost, ghostAt, traveler } from './characters';
import { backMotes, brightness, crystal, crystalAt, frontMotes, pedestal } from './crystal';
import { advance, type Game, newGame, showing } from './game';
import { card, sign } from './hud';
import { reveal, tapBursts } from './reveal';
import { crates, lights, pines, snowfall } from './scenery';
import { wagon } from './wagon';

let game: Game | undefined;

/**
 * The Kannaka Artifact Exchange: a traveling merchant wagon from another
 * reality, parked in the snow. A luminous crystal turns above a pedestal
 * before its open storefront, and each tap summons an artifact with its own
 * name and origin story, until the wagon's shelves hold all twelve.
 */
const booth: NorthPoleSquare = {
  id: 'flaukowski',
  name: 'Kannaka Artifact Exchange',
  description:
    'A traveling merchant wagon from another reality: tap its turning crystal to summon artifacts and their stories.',
  stall: { shape: 'food-truck', roof: 'violet', trim: 'gold' },
  draw(ctx, size, time, pointer) {
    game = advance(game ?? newGame(time), time, pointer, size);
    const now = game;
    const { look } = now;
    const shown = showing(now, time);
    const since = now.shown ? time - now.shown.at : undefined;
    const joy = delight(since);
    scene(ctx, size, time, (c) => {
      pines(c);
      wagon(c, now.found, time);
      lights(c, time);
      crates(c);
      pedestal(c, time);
      traveler(c, time, look, joy);
      const centre = crystalAt(time, look);
      backMotes(c, centre, time);
      crystal(
        c,
        centre,
        time,
        brightness(look),
        1 + 0.2 * Math.max(0, 1 - (since ?? Infinity) / 600),
      );
      frontMotes(c, centre, time);
      ghost(c, ghostAt(time, look, joy), time, look);
      if (shown) reveal(c, shown, centre, time);
      tapBursts(c, now.taps, centre, time);
      snowfall(c, time);
      sign(c, time);
      card(c, now, shown);
    });
  },
};

export default booth;
