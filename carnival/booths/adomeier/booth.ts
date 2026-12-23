import { scene } from '../../../src/northpole/diorama';
import type { NorthPoleSquare } from '../../../src/northpole/square';
import { pourOf } from './angling';
import { barrels } from './barrels';
import { cabin, smoke } from './cabin';
import { dog } from './dog';
import { fishing } from './fishing';
import { advance, type Game, newGame } from './game';
import { catchBoard, footer, sparkles, stoutCard } from './hud';
import { ice } from './lake';
import { pines, signs, snowfall } from './scenery';

let game: Game | undefined;

/**
 * Barrel Brews and Fishing: a Minnesota ice fishing retreat with a
 * barrel-aged stout brewery, at dusk. A timber cabin with a dark green roof
 * stands by a frozen lake, three stout barrels wait by the ice, and a golden
 * retriever dozes by the door. Tap a barrel for a stout, tap a chair by a
 * hole, then jig the line and tap when the bobber goes under.
 */
const booth: NorthPoleSquare = {
  id: 'adomeier',
  name: 'Barrel Brews and Fishing',
  description:
    'A cozy Minnesota ice fishing cabin with barrel-aged stouts: pick a stout, take a chair by the ice and jig for a trophy muskie.',
  stall: { shape: 'cabin', roof: 'pine', trim: 'gold' },
  draw(ctx, size, time, pointer) {
    game = advance(game ?? newGame(time), time, pointer, size);
    const now = game;
    // The glass stays under the tap until the visitor takes a chair with it.
    const pouring = now.chair === undefined ? pourOf(now, time) : undefined;
    scene(ctx, size, time, (c) => {
      pines(c);
      cabin(c, time);
      smoke(c, time);
      dog(c, now.look, time);
      ice(c, time);
      fishing(c, now, time);
      barrels(c, now.stout, now.look, pouring);
      signs(c, time);
      snowfall(c, time);
      stoutCard(c, now.stout);
      catchBoard(c, now.caught, now.best);
      footer(c, now, time);
      sparkles(c, now.taps, time);
    });
  },
};

export default booth;
