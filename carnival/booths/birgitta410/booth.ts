import { scene } from '../../../src/northpole/diorama';
import type { NorthPoleSquare } from '../../../src/northpole/square';
import { dripX, drip, flame as flameOn, rack, steam, sugarloaf as loafOn } from './fire';
import { deckBehind, deckFront, ladder, barrel } from './gallery';
import { advance, type Game, newGame, stageOf } from './game';
import { footer, scoreboard, sparkles } from './hud';
import { firePit, kettle, punch } from './kettle';
import { counter, menuBoard, queue, robin } from './market';
import { dripsFalling, flame, prost, ripples, shrug, splash, sugarloaf } from './pour';
import { pourer, rumSplash, rumStream } from './pourer';
import { castle, houses } from './town';

let game: Game | undefined;

/**
 * Feuerzangenbowle: a giant copper kettle of punch in a little Franconian
 * market square at dusk. An elf on its gallery pours rum over the sugarloaf on
 * the fire-tongs rack every twelve seconds, it burns blue and gold, and
 * caramel drips into the punch. Inside, Ladle Pour: tap as the swinging
 * ladle passes over the sugar to fill the chalkboard towards 9,000 litres.
 */
const booth: NorthPoleSquare = {
  id: 'birgitta410',
  name: 'Feuerzangenbowle',
  description:
    'A giant copper kettle of flaming punch in a snowy Franconian market: tap to pour the rum right over the sugarloaf.',
  stall: { shape: 'chalet', roof: 'berry', trim: 'cream' },
  draw(ctx, size, time, pointer) {
    game = advance(game ?? newGame(time), time, pointer, size);
    const now = game;
    const stage = stageOf(now, time);
    const { pour, ladle } = stage;
    const burning = pour ? flame(pour, time) : 0;
    const loaf = pour ? sugarloaf(pour, time) : { left: 1, drop: 0 };
    const rings = pour ? ripples(pour, time).map(({ k, age }) => ({ x: dripX(k), age })) : [];
    const splashing = pour && splash(pour, time);
    scene(ctx, size, time, (c) => {
      castle(c, time);
      houses(c, time);
      firePit(c, time);
      deckBehind(c);
      kettle(c, time);
      punch(c, time, rings);
      robin(c, now.look, time);
      barrel(c, ladle.dip);
      pourer(c, ladle, now.look, pour && shrug(pour, time), time);
      rack(c);
      loafOn(c, loaf.left, loaf.drop, burning);
      flameOn(c, burning, time);
      for (const { k, fall } of pour ? dripsFalling(pour, time) : []) drip(c, k, fall);
      rumStream(c, ladle, pour?.quality === 'miss');
      deckFront(c, time);
      if (pour && splashing !== undefined) rumSplash(c, pour.offset, splashing);
      ladder(c);
      menuBoard(c);
      counter(c, time);
      queue(c, pour && prost(pour, time), now.look, time);
      steam(c, time, burning);
      scoreboard(c, stage);
      footer(c, stage);
      sparkles(c, now.taps, time);
    });
  },
};

export default booth;
