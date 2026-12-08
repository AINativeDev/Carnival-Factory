/**
 * The Hot Chocolate Booth: the square itself, and the order its parts are
 * painted in, back to front, so nearer things cover farther ones. Each part
 * lives in its own file, named for what it is in the scene.
 */
import { glow, pine, scene } from '../../../src/northpole/diorama';
import type { NorthPoleSquare } from '../../../src/northpole/square';
import { onFace } from './brush';
import { elves } from './elves';
import { machine, TRAY } from './machine';
import { mug } from './mug';
import { advance, type Game, newGame } from './pour';
import { hud } from './hud';
import { burst, snow } from './steam';

/** The visit's game, the booth's one memory between frames. */
let game: Game | undefined;

/** The pointer in the square's 0 to 100 units, or undefined while it is away. */
function inUnits(pointer: Parameters<NorthPoleSquare['draw']>[3], size: number) {
  return pointer && { x: (pointer.x / size) * 100, y: (pointer.y / size) * 100 };
}

/** A vending machine of the best hot chocolate in town, and Perfect Pour, its game. */
const booth: NorthPoleSquare = {
  id: 'sk01',
  name: 'Hot Chocolate Booth',
  description:
    'Vending the best virtual hot chocolate in town: tap to stop each pour right on the gold line.',
  stall: { shape: 'food-truck', roof: 'cocoa', trim: 'cream' },
  draw(ctx, size, time, pointer) {
    const now = advance(game ?? newGame(time), time, pointer);
    game = now;
    const at = inUnits(pointer, size);
    const rim = onFace(TRAY.u, TRAY.v - 16);
    scene(ctx, size, time, () => {
      pine(ctx, 14, 58, 16);
      pine(ctx, 88, 58, 13);
      // The warm pool the machine's hatch throws on the snow.
      glow(ctx, rim.x, rim.y + 18, 26, 0.9 + 0.1 * Math.sin(time / 1_100));
      machine(ctx, time);
      // The steam leans towards the pointer: right of the mug leans right.
      const lean = at ? Math.max(-1, Math.min(1, (at.x - rim.x) / 30)) : 0;
      mug(ctx, now, time, lean);
      elves(ctx, now, time, at);
      if (at) glow(ctx, at.x, at.y, 6, 0.8);
      snow(ctx, time);
      if (now.tap)
        burst(ctx, (now.tap.x / size) * 100, (now.tap.y / size) * 100, time - now.tap.at);
      // The verdict rises over the barista's head, as their cheer.
      hud(ctx, now, time, 26, 29);
    });
  },
};

export default booth;
