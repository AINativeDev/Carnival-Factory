import { scene } from '../../../src/northpole/diorama';
import type { NorthPoleSquare } from '../../../src/northpole/square';
import { caption, hint, yearBeads } from './hud';
import { embroidery } from './embroidery';
import { outdoors, paintScene } from './scenes';
import { advance, newStory, type Story } from './story';
import { chaff, companion } from './touches';

let story: Story | undefined;

/** Paints in the drawing's 0 to 100 units, with no backdrop: the hut has walls of its own. */
function indoors(
  ctx: CanvasRenderingContext2D,
  size: number,
  time: number,
  paint: (ctx: CanvasRenderingContext2D, time: number) => void,
) {
  ctx.save();
  ctx.scale(size / 100, size / 100);
  paint(ctx, time);
  ctx.restore();
}

/**
 * Didukh, Spirit of the Family: the Ukrainian Christmas sheaf of wheat through
 * its year, one tap at a time, from the harvest field to Holy Evening in the
 * hut, the snowy garden and spring, framed in cross-stitch, with captions in
 * Ukrainian, English and German.
 */
const booth: NorthPoleSquare = {
  id: 'spoltorak-go7',
  name: 'Didukh: Spirit of the Family',
  description:
    'Gather the last sheaf, tie the Ukrainian didukh, light the first star on Holy Evening and follow it round the year.',
  stall: { shape: 'cabin', roof: 'gold', trim: 'berry' },
  draw(ctx, size, time, pointer) {
    story = advance(story ?? newStory(time), time, pointer, size);
    const now = story;
    const unit = 100 / size;
    const at = pointer ? { x: pointer.x * unit, y: pointer.y * unit } : undefined;
    const frame = outdoors(now) ? scene : indoors;
    frame(ctx, size, time, (c) => {
      paintScene(c, now, time, at);
      chaff(c, now.burst, time);
      companion(c, at, time);
      embroidery(c);
      caption(c, now);
      yearBeads(c, now);
      hint(c, now, time);
    });
  },
};

export default booth;
