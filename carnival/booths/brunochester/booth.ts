import { scene } from '../../../src/northpole/diorama';
import type { NorthPoleSquare } from '../../../src/northpole/square';
import { flying, pops, shaker, snow, steam } from './air';
import { awning, cart, hatchInside, lantern } from './cart';
import { hopHeight, penguin } from './customer';
import { churrosOut, demoOut } from './flight';
import { advance, type Game, newGame } from './game';
import { hud } from './hud';
import { giantChurros, roof, roofLights } from './roof';
import { bench, crate, pines } from './scenery';
import { counter, elf, fryer } from './vendor';

let game: Game | undefined;

/** How long ago the latest churro was caught, or undefined when none was just now. */
function sinceCatch(now: Game, time: number): number | undefined {
  const last = now.pops.filter((p) => p.caught).at(-1);
  return last ? time - last.at : undefined;
}

/**
 * A churro cart in the snow at dusk, three giant sugared churros on its roof
 * telling everyone what's sold here. An elf fries churros in the hatch and
 * flips them into the air, a penguin waits in the queue, and the pointer
 * shakes sugar. Tap to play: catch the flying churros before they land.
 */
const booth: NorthPoleSquare = {
  id: 'brunochester',
  name: 'Churros Booth',
  description:
    'A churro cart in the snow with three giant churros on its roof: catch the churros the elf flips into the air.',
  stall: { shape: 'food-truck', roof: 'gingerbread', trim: 'cream' },
  draw(ctx, size, time, pointer) {
    game = advance(game ?? newGame(time), time, pointer, size);
    const now = game;
    const here = pointer ? { x: (pointer.x * 100) / size, y: (pointer.y * 100) / size } : undefined;
    const inAir =
      now.phase === 'playing' ? churrosOut(now.roundStart, time, now.caught) : demoOut(time);

    scene(ctx, size, time, (c) => {
      pines(c);
      crate(c);
      cart(c, time);
      hatchInside(c, time);
      elf(c, time, here);
      counter(c);
      fryer(c, time);
      awning(c, time);
      lantern(c, time);
      roof(c);
      roofLights(c, time);
      giantChurros(c, time, here);
      bench(c);
      penguin(c, time, here, hopHeight(sinceCatch(now, time)));
      steam(c, time);
      flying(c, inAir);
      snow(c, time);
      pops(c, now.pops, time);
      if (here) shaker(c, here, time);
      hud(c, now, time);
    });
  },
};

export default booth;
