/**
 * The AIND Theater: an old-timey movie house whose silver screen loops the
 * podcast's scenes. A tap on the screen swaps the reel, and the reel number is
 * the booth's one memory between frames.
 */
import { scene } from '../../../src/northpole/diorama';
import type { NorthPoleSquare, SquarePointer } from '../../../src/northpole/square';
import { drawBeam, drawCurtains, drawFrame, drawMarquee, drawSeats } from './house';
import { reelAfter, reelNamed } from './reels';
import { drawReel, tapsOnScreen } from './screen';

/** The reel on the screen, kept for the visit. */
let reel = 0;

const booth: NorthPoleSquare = {
  id: 'tommyd-commits',
  name: 'The AIND Theater',
  description: 'An old-timey movie house looping scenes from the AI Native Dev podcast.',
  stall: { shape: 'chalet', roof: 'berry', trim: 'gold' },
  draw(ctx: CanvasRenderingContext2D, size: number, time: number, pointer?: SquarePointer) {
    reel = reelAfter(reel, tapsOnScreen(pointer, size));
    scene(ctx, size, time, (paint, now) => {
      drawFrame(paint);
      drawReel(paint, reelNamed(reel), now);
      drawCurtains(paint);
      drawMarquee(paint, now);
      drawBeam(paint, now);
      drawSeats(paint);
    });
  },
};

export default booth;
