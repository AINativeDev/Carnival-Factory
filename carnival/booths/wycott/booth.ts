/**
 * Margarete's Milk Mugs: puts the Christmas-market chalet, its dancing
 * children, the painted mugs, the flavour jars and the waiting customer
 * together back to front, and keeps the round of orders as its one memory.
 */
import { pine, scene } from '../../../src/northpole/diorama';
import type { NorthPoleSquare } from '../../../src/northpole/square';
import { drawChalet } from './chalet';
import { drawCounter, drawPot, drawTakeHome } from './counter';
import { DANCERS_DRESS, drawChild, lookToward } from './children';
import { drawCustomer } from './customer';
import { drawBursts, drawCarol, drawSnow, drawSteam } from './effects';
import { advance, type Game, newGame } from './game';
import { drawHint, drawScore, drawSign } from './hud';
import { BARRELS, DANCERS, MUG_BASES, POT, type Target, targetAt } from './layout';
import { drawJar, drawMug } from './mugs';

/** How long, in ms, a child holds the jug up after a mug is picked. */
const POUR_MS = 900;

let game: Game | undefined;

/** Which side of a dancer the picked mug is on, while they pour: -1 left, 1 right, 0 not pouring. */
function pouring(dancer: number, game: Game, time: number): number {
  if (game.chosen === null || time - game.pouredAt > POUR_MS) return 0;
  const server = game.chosen < 2 ? 0 : 1;
  const mug = MUG_BASES.at(game.chosen);
  const foot = DANCERS.at(dancer);
  if (dancer !== server || !mug || !foot) return 0;
  return mug.x < foot.x ? -1 : 1;
}

function paint(
  ctx: CanvasRenderingContext2D,
  time: number,
  game: Game,
  hover: Target | undefined,
  px: number | undefined,
) {
  pine(ctx, 16, 61, 20);
  pine(ctx, 9, 66, 13);
  pine(ctx, 91, 66, 15);
  drawChalet(ctx, time);
  const joy = game.phase === 'done' ? 1 : 0;
  DANCERS.forEach((foot, n) => {
    const dancer = DANCERS_DRESS.at(n);
    if (dancer)
      drawChild(ctx, foot, dancer, time, lookToward(foot, px), pouring(n, game, time), joy);
  });
  drawCounter(ctx, time);
  drawPot(ctx);
  drawSteam(ctx, { x: POT.x, y: POT.y - 5 }, time);
  MUG_BASES.forEach((base, n) => {
    const chosen = game.chosen === n;
    const lit = chosen || (hover?.kind === 'mug' && hover.index === n);
    drawMug(ctx, base, n, 1, chosen ? 1.5 : 0, lit);
    if (chosen) drawSteam(ctx, { x: base.x, y: base.y - 6.5 }, time, 0.8);
  });
  BARRELS.forEach((base, n) => {
    drawJar(ctx, base, n, hover?.kind === 'flavour' && hover.index === n, time);
  });
  drawTakeHome(ctx);
  drawCustomer(ctx, game, time);
  drawCarol(ctx, DANCERS, time, joy);
  drawBursts(ctx, game.bursts, time);
  drawSnow(ctx, time);
  drawSign(ctx, time);
  if (game.phase !== 'idle') drawScore(ctx, game);
  drawHint(ctx, game, time);
}

/** Children in traditional dress dance and serve steaming milk in painted mugs; fill three orders. */
const booth: NorthPoleSquare = {
  id: 'wycott',
  name: 'Margarete’s Milk Mugs',
  description:
    'Children in traditional German dress dance and serve hot milk in painted mugs: fill three orders.',
  stall: { shape: 'chalet', roof: 'berry', trim: 'snow' },
  draw(ctx, size, time, pointer) {
    const now = advance(game ?? newGame(time), time, pointer, size);
    game = now;
    const px = pointer ? (pointer.x * 100) / size : undefined;
    const hover = pointer
      ? targetAt((pointer.x * 100) / size, (pointer.y * 100) / size)
      : undefined;
    scene(ctx, size, time, (c, t) => {
      paint(c, t, now, hover, px);
    });
  },
};

export default booth;
