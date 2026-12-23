import { scene } from '../../../src/northpole/diorama';
import type { NorthPoleSquare } from '../../../src/northpole/square';
import { cheer, flying, lanternsLit, robotStanding, rocketAt } from './flight';
import { advance, type Game, newGame, onRocket } from './game';
import { bursts, counter, namePlate, tMinus } from './hud';
import { gantry, pad, tower } from './letters';
import { missionControl, workbench } from './mission';
import { crowd } from './people';
import { presentsAt } from './presents';
import { plume, rocket, trail } from './rocket';
import { parachute, snowfall, stars } from './sky';

let game: Game | undefined;

/**
 * The All Things AI Launchpad: the community's logo built out of snow and
 * timber, a big ice-blue A as the launch gantry with a stubby cream rocket
 * inside it and a tall I beside it as the countdown tower. About every ten
 * seconds the lanterns count down, the rocket loops among the stars and
 * drops presents on tiny parachutes, and the crowd cheers it home.
 */
const booth: NorthPoleSquare = {
  id: 'mrhinkle',
  name: 'All Things AI Launchpad',
  description:
    'A launch pad built as the All Things AI logo: tap the rocket to launch it and catch the presents it drops.',
  stall: { shape: 'lighthouse', roof: 'ice', trim: 'gingerbread' },
  draw(ctx, size, time, pointer) {
    game = advance(game ?? newGame(time), time, pointer, size);
    const now = game;
    const since = time - now.liftoff;
    const up = flying(since);
    const pose = rocketAt(since);
    const hovered = !up && now.look !== undefined && onRocket(now.look);
    const landed = now.landedAt === undefined ? undefined : time - now.landedAt;
    scene(ctx, size, time, (c) => {
      stars(c, time);
      tMinus(c);
      counter(c, now.caught);
      pad(c);
      gantry(c);
      tower(c, lanternsLit(since), time);
      if (up) trail(c, since);
      rocket(c, pose, time, hovered);
      plume(c, since);
      missionControl(c, since, time);
      workbench(c, robotStanding(landed), time);
      crowd(c, cheer(since), now.look, time);
      for (const present of presentsAt(since, now.taken)) parachute(c, present, time);
      snowfall(c, time);
      bursts(c, now.bursts, time);
      namePlate(c, up, time);
    });
  },
};

export default booth;
