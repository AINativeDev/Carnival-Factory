/**
 * Lamplight Harbour: a night harbour at the North Pole, where a walrus keeper
 * turns a lighthouse's beam to guide penguins in tin bathtubs home to the
 * cocoa dock. Puts the sky, the water, the dock, the bathtubs and the
 * lighthouse together back to front, and keeps the game as its one memory.
 */
import { iso, scene } from '../../../src/northpole/diorama';
import type { NorthPoleSquare } from '../../../src/northpole/square';
import { onScreen } from './boats';
import { dock } from './dock';
import { advance, type Game, newGame } from './game';
import { inBeam, inFlare, LIGHTHOUSE } from './harbour';
import { hud } from './hud';
import { CHEER, keeper, leanToward } from './keeper';
import { lighthouse } from './lighthouse';
import { bathtub, drifting } from './penguins';
import { aurora, dawn, nightfall, snowfall } from './sky';
import { beam, buoys, flare, floes, water } from './water';

let game: Game | undefined;

/** How long the dawn takes to rise at the end of a round, in ms. */
const SUNRISE = 1_500;

/** Paints the harbour for the game as it is, with the pointer's place across the square, if any. */
function harbour(ctx: CanvasRenderingContext2D, time: number, state: Game, pointerX?: number) {
  const clock = state.endedAt ?? state.clock;
  nightfall(ctx);
  aurora(ctx, time, state.home);
  if (state.endedAt !== null) dawn(ctx, Math.min(1, (state.clock - state.endedAt) / SUNRISE));
  water(ctx, time);
  floes(ctx, time);
  buoys(ctx, time);
  dock(ctx, time, state.home);
  for (const bump of state.bumps) drifting(ctx, bump, state.clock);
  const behind = iso(LIGHTHOUSE.gx, LIGHTHOUSE.gy).y;
  const boats = state.boats
    .map((boat) => ({ boat, at: onScreen(boat, clock) }))
    .sort((a, b) => a.at.y - b.at.y);
  const sail = ({ boat, at }: (typeof boats)[number]) => {
    const lit = inBeam(state.aim, at) || inFlare(state.flare, at, clock);
    bathtub(ctx, boat, at, lit, clock, time);
  };
  boats.filter(({ at }) => at.y < behind).forEach(sail);
  lighthouse(ctx, time, 3 - state.lost);
  boats.filter(({ at }) => at.y >= behind).forEach(sail);
  beam(ctx, state.aim);
  keeper(ctx, time, leanToward(pointerX), state.clock - state.lastHome < CHEER);
  flare(ctx, state.flare, state.clock);
  snowfall(ctx, time);
  hud(ctx, state, time);
}

/** Lamplight Harbour: hold the lighthouse's beam on a bathtub to guide its penguin home. */
const booth: NorthPoleSquare = {
  id: 'thetechoddbug',
  name: 'Lamplight Harbour',
  description:
    'Turn the lighthouse beam over a night harbour to guide penguins in bathtubs home to the cocoa dock.',
  stall: { shape: 'lighthouse', roof: 'berry', trim: 'snow', scene: 'chiaroscuro' },
  draw(ctx, size, time, pointer) {
    const state = advance(game ?? newGame(time), time, pointer, size);
    game = state;
    const pointerX = pointer ? (pointer.x / size) * 100 : undefined;
    scene(ctx, size, time, (inside) => {
      harbour(inside, time, state, pointerX);
    });
  },
};

export default booth;
