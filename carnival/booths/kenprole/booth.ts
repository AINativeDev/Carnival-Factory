/**
 * Rockefeller Center Christmas Rink: the giant tree glowing over the sunken
 * rink at night, the gold statue before its waterfall, skaters on their loop,
 * tourists snapping photos and a cocoa stall, put together back to front. A
 * tap calls a fast figure-eight and brightens the tree; tapping as the gold
 * skater crosses the star on the ice scores a perfect spin. The `Rink` is the
 * booth's one memory, for this visit.
 */
import { iso, scene } from '../../../src/northpole/diorama';
import type { NorthPoleSquare } from '../../../src/northpole/square';
import { drawCocoaStall } from './cocoa-stall';
import { drawBackCrowd, drawFlags, drawFrontCrowd } from './crowd';
import { drawHud } from './hud';
import { drawFrontRail, drawIce, drawStatue, drawWaterfall, STAR } from './plaza';
import { advance, newRink, type Rink, skaterAt, treeFlare } from './rink-show';
import { drawSkaters } from './skaters';
import { drawSkyline, drawSnowfall } from './skyline';
import { drawTree } from './tree';

let rink: Rink = newRink();

/** The rink at night with its tree, its skaters, its crowd and its cocoa. */
const booth: NorthPoleSquare = {
  id: 'kenprole',
  name: 'Rockefeller Center Christmas Rink',
  description:
    'The giant tree twinkles over the rink at night: tap for a figure-eight as the gold skater crosses the star.',
  stall: { shape: 'stall', roof: 'pineDark', trim: 'gold' },
  draw(ctx, size, time, pointer) {
    rink = advance(rink, time, pointer, size);
    const near = pointer ? { x: (pointer.x / size) * 100, y: (pointer.y / size) * 100 } : undefined;
    const flare = treeFlare(rink, time);
    const lead = skaterAt(0, rink, time);
    const leader = iso(lead.gx, lead.gy, -2);
    const onStar = Math.max(0, 1 - Math.hypot(leader.x - STAR.x, leader.y - STAR.y) / 5);
    scene(ctx, size, time, () => {
      drawSkyline(ctx);
      drawTree(ctx, time, flare, near);
      drawFlags(ctx, time);
      drawWaterfall(ctx, time);
      drawStatue(ctx, time, flare);
      drawCocoaStall(ctx, time);
      drawBackCrowd(ctx, time);
      drawIce(ctx, time, onStar, near);
      drawSkaters(ctx, rink, time, near);
      drawFrontRail(ctx);
      drawFrontCrowd(ctx, time);
      drawSnowfall(ctx, time);
      drawHud(ctx, rink, time, pointer !== undefined, STAR);
    });
  },
};

export default booth;
