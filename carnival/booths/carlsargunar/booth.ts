import { scene } from '../../../src/northpole/diorama';
import type { NorthPoleSquare } from '../../../src/northpole/square';
import { snow, steam } from './air';
import { bugsOut, ROUND, wanderer } from './bugs';
import { coder } from './coder';
import { bug, squashes } from './critters';
import { books, desk, keyboard, pines } from './desk';
import { advance, escaped, type Game, newGame } from './game';
import { duck, lamp, mug, MUG_TOP, pottedPine, stickyNotes } from './gear';
import { hud, sign } from './hud';
import { laptop, monitor, screenLight } from './screens';

let game: Game | undefined;

/**
 * A developer's desk out on the snow at dusk: a big monitor typing code, a
 * laptop running its build, a comfy chair with an elf coder in it, coffee, a
 * rubber duck and a lamp whose light follows the pointer. Tap to play: squash
 * the bugs that crawl out of the code before they get away into production.
 */
const booth: NorthPoleSquare = {
  id: 'carlsargunar',
  name: 'Carlcod.es',
  description:
    'A developer’s desk at dusk with a monitor, a laptop, a comfy chair and coffee: squash the bugs before they ship.',
  stall: { shape: 'cabin', roof: 'violet', trim: 'mint' },
  draw(ctx, size, time, pointer) {
    game = advance(game ?? newGame(time), time, pointer, size);
    const now = game;
    const here = pointer ? { x: (pointer.x * 100) / size, y: (pointer.y * 100) / size } : undefined;
    const playing = now.phase === 'playing';
    const speed = playing ? 2 : 1;
    const away = escaped(now, Math.min(time, now.roundStart + ROUND));
    const status = playing ? `tests: ${String(now.score)} passing` : 'main: all green';

    scene(ctx, size, time, (c) => {
      pines(c);
      desk(c);
      lamp(c, time, here);
      screenLight(c, time);
      monitor(c, time, speed, status, away === 0 || !playing);
      stickyNotes(c, time);
      pottedPine(c);
      laptop(c, time);
      books(c);
      keyboard(c, time, speed);
      mug(c);
      steam(c, MUG_TOP, time);
      duck(c, time, here);
      coder(c, time, speed, here);
      if (playing) for (const crawler of bugsOut(now.roundStart, time, now.fixed)) bug(c, crawler);
      else if (now.phase === 'rest') bug(c, wanderer(time), 0.85);
      squashes(c, now.squashes, time);
      snow(c, time);
      sign(c, time);
      hud(c, now, time, away);
    });
  },
};

export default booth;
