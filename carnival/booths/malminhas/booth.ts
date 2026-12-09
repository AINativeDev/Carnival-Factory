/**
 * Igloo Home: an igloo on the snow at dusk under the northern lights, and a
 * bundled-up ice fisher who steps out, chisels a hole in the frozen lake,
 * fishes, carries the catch home and goes inside while the hole freezes shut,
 * again and again. Tap as the bobber dips to land the fish. The `Pond` is the
 * booth's one memory, for this visit.
 */
import { pine, scene } from '../../../src/northpole/diorama';
import type { NorthPoleSquare } from '../../../src/northpole/square';
import { drawFisher } from './fisher';
import { advance, newPond, type Pond } from './fishing';
import { drawHud } from './hud';
import { drawIgloo, WINDOW } from './igloo';
import { drawLake } from './lake';
import { aurora, snowfall } from './sky';

let pond: Pond | undefined;

/** How close the pointer is to the igloo's window, from 0 far away to 1 right over it. */
export function nearWindow(at: { x: number; y: number } | undefined): number {
  if (!at) return 0;
  return Math.max(0, 1 - Math.hypot(at.x - WINDOW.x, at.y - WINDOW.y) / 25);
}

/** The igloo, the lake and the fisher's trips, with the little fishing game. */
const booth: NorthPoleSquare = {
  id: 'malminhas',
  name: 'Igloo Home',
  description:
    'An ice fisher steps out of the igloo, opens a hole in the lake and fishes: tap as the bobber dips to land one.',
  stall: { shape: 'igloo', roof: 'ice', trim: 'berry' },
  draw(ctx, size, time, pointer) {
    pond = advance(pond ?? newPond(time), time, pointer, size);
    const { trip } = pond;
    const look = pointer ? { x: (pointer.x / size) * 100, y: (pointer.y / size) * 100 } : undefined;
    scene(ctx, size, time, () => {
      aurora(ctx, time);
      drawLake(ctx, trip, time, look);
      pine(ctx, 58, 54, 13);
      pine(ctx, 80, 60, 14);
      pine(ctx, 89, 65, 9);
      drawIgloo(ctx, time, nearWindow(look));
      drawFisher(ctx, trip, time, look);
      snowfall(ctx, time);
      if (pond) drawHud(ctx, pond, time, pointer !== undefined);
    });
  },
};

export default booth;
