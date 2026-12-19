import { scene } from '../../../src/northpole/diorama';
import type { NorthPoleSquare } from '../../../src/northpole/square';
import { drinksBar } from './bar';
import { backRow, frontRow, type Mood } from './crowd';
import { embers, firelight, flames, flyingLog, pit, smoke, sparkBurst } from './fire';
import { advance, type Game, newGame } from './game';
import { footer, nameBoard, newFind, shout, sparkles, tally } from './hud';
import { FIRE, WOODPILE_TOP } from './layout';
import { backLights, discoBall, frontLights } from './lights';
import { backPosts, backWall, frontPosts, roof, woodpile } from './pavilion';
import { cheerOf, discoOf, flareOf, latest, logFlight, tumbleOf } from './surprises';

let game: Game | undefined;

/**
 * Club Flib: a crackling firepit under an open-sided log-cabin roof with a
 * smoke vent, at dusk, with penguins, polar bears, an arctic fox, an elf and a
 * person in a bobble hat sitting round it on logs, and a polar bear keeping a
 * little bar. Festoon lights fade slowly round the pitch. Every tap plays one
 * of five surprises at random; the tally counts them until all five are found.
 */
const booth: NorthPoleSquare = {
  id: 'darkflib',
  name: 'Club Flib',
  description:
    'A crackling covered firepit with penguins, polar bears and friends on logs, and a polar bear bar: tap for one of five surprises.',
  stall: { shape: 'cabin', roof: 'cocoa', trim: 'lantern' },
  draw(ctx, size, time, pointer) {
    game = advance(game ?? newGame(time), time, pointer, size);
    const now = game;
    const at = (kind: Parameters<typeof latest>[1]) => latest(now.surprises, kind, time);
    const logAt = at('log');
    const flare = logAt === undefined ? 0 : flareOf(logAt);
    const thrown =
      logAt === undefined
        ? undefined
        : logFlight(logAt, WOODPILE_TOP, { x: FIRE.x, y: FIRE.y - 3 });
    const sparkAt = at('sparks');
    const disco = discoOf(at('disco') ?? 1);
    const tumbleAt = at('tumble');
    const mood: Mood = {
      time,
      look: now.look,
      cheer: cheerOf(at('cheer') ?? 1),
      tumble: tumbleAt === undefined ? { tilt: 0, hop: 0 } : tumbleOf(tumbleAt),
    };
    scene(ctx, size, time, (c) => {
      backLights(c, time, disco);
      firelight(c, time, flare + (sparkAt === undefined ? 0 : 0.4));
      backPosts(c);
      backWall(c);
      woodpile(c, thrown ? 1 : 0);
      backRow(c, mood);
      pit(c, time);
      flames(c, time, flare);
      frontRow(c, mood);
      drinksBar(c, time, now.look, mood.cheer.bubble);
      frontPosts(c);
      roof(c);
      smoke(c, time, flare);
      nameBoard(c, time);
      discoBall(c, time, disco);
      embers(c, time, now.look);
      if (sparkAt !== undefined) sparkBurst(c, sparkAt);
      if (thrown) flyingLog(c, thrown, time);
      frontLights(c, time, disco);
      shout(c, mood.cheer.bubble);
      tally(c, now);
      newFind(c, now, time);
      footer(c, now);
      sparkles(c, now.taps, time);
    });
  },
};

export default booth;
