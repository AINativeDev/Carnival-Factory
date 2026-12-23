import { pine, scene } from '../../../src/northpole/diorama';
import type { NorthPoleSquare } from '../../../src/northpole/square';
import { puffs, snow, steam } from './air';
import { awning } from './awning';
import { advance, cheer, type Game, newGame, picksAt, ripeness, wanted } from './game';
import { guest } from './guest';
import { hud } from './hud';
import { appleUnder } from './orchard';
import { stand } from './stand';
import { orchard } from './tree';
import { holding, trips } from './trips';

let game: Game | undefined;

/** How long the guest shakes their head at the wrong colour, in ms. */
const GRUMBLE = 700;

/**
 * A candy apple stand under a red and white striped canvas, with an orchard
 * behind it: tap the red or yellow apple the guest wants, and watch it fly into
 * the cinnamon glaze, come out on a stick and land in their hand.
 */
const booth: NorthPoleSquare = {
  id: 'nejcs',
  name: 'Candy Apples',
  description:
    'A candy apple stand with an orchard behind: pick the apple each guest wants and watch it get its cinnamon glaze.',
  stall: { shape: 'stall', roof: 'berry', trim: 'snow' },
  draw(ctx, size, time, pointer) {
    game = advance(game ?? newGame(time), time, pointer, size);
    const now = game;
    const picks = picksAt(now, time);
    const here = pointer ? { x: (pointer.x * 100) / size, y: (pointer.y * 100) / size } : undefined;
    const under = here && now.phase !== 'over' ? appleUnder(here) : undefined;
    const hovered = under !== undefined && ripeness(picks, under, time) >= 1 ? under : undefined;
    const grumble = Math.max(0, 1 - (time - now.grumbleAt) / GRUMBLE);

    scene(ctx, size, time, (c) => {
      pine(c, 92, 62, 12);
      pine(c, 8, 64, 10);
      orchard(c, time, picks, hovered);
      stand(c, time);
      steam(c, time);
      awning(c, time);
      guest(
        c,
        {
          wants: wanted(now, time),
          cheer: cheer(picks, time),
          grumble,
          served: now.phase === 'rest' ? Math.floor(time / 3_000) : now.score,
          holding: holding(picks, time),
        },
        time,
        here,
      );
      trips(c, picks, time);
      puffs(c, now.taps, time);
      snow(c, time);
      hud(c, now, time);
    });
  },
};

export default booth;
