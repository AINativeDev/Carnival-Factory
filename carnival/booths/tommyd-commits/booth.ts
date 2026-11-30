/**
 * The AIND Theater: an old-timey picture house whose screen loops the latest
 * episode of a podcast as black-and-white film, and a game of keeping its
 * volume just right for an audience of elves. Puts the house, the film, the
 * crowd and the controls together back to front, and keeps the game as the
 * booth's one memory.
 */
import type { NorthPoleSquare } from '../../../src/northpole/square';
import { audience } from './audience';
import { film } from './film';
import { advance, feeling, type Game, levelOf, newGame, secondsIn } from './game';
import { curtains, proscenium, walls } from './house';
import { hud } from './hud';
import { banner, beam, marquee } from './marquee';

/** How long the sound must stay just right before the audience claps, in ms. */
const APPLAUSE = 1_500;

let game: Game | undefined;

const booth: NorthPoleSquare = {
  id: 'tommyd-commits',
  name: 'The AIND Theater',
  description:
    'An old-timey picture house looping the latest AI Native Dev episode: keep its volume just right for the elves.',
  stall: { shape: 'chalet', roof: 'berry', trim: 'gold', scene: 'chiaroscuro' },
  draw(ctx, size, time, pointer, keys) {
    game = advance(game ?? newGame(time), time, pointer, size, keys);
    const seconds = secondsIn(game, time);
    const level = levelOf(game, time);
    const sound = feeling(level);
    const lookAt = pointer
      ? { x: (pointer.x / size) * 100, y: (pointer.y / size) * 100 }
      : undefined;
    ctx.save();
    ctx.scale(size / 100, size / 100);
    ctx.beginPath();
    ctx.rect(0, 0, 100, 100);
    ctx.clip();
    walls(ctx, time);
    proscenium(ctx);
    film(ctx, game, time, seconds, level);
    curtains(ctx, time);
    marquee(ctx, time);
    banner(ctx, time);
    beam(ctx, time);
    const walkedOut = game.phase === 'ended' && game.walkedOut;
    audience(
      ctx,
      {
        feeling: game.phase === 'ended' ? 'right' : sound,
        clapping:
          game.phase === 'ended'
            ? !game.walkedOut
            : game.rightSince !== null && time - game.rightSince > APPLAUSE,
        patience: walkedOut ? 0 : game.patience,
        lookAt: lookAt?.x,
      },
      time,
    );
    hud(ctx, game, level, sound, seconds, lookAt, time);
    ctx.restore();
  },
};

export default booth;
