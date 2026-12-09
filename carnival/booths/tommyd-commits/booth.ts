/**
 * Shooting Gallery: a carnival shooting gallery at the North Pole, where a
 * cork gun on the counter pops tin stars, ducks and bullseyes riding their
 * rails, and a gold present now and then on the high wire. Puts the gallery,
 * the targets, the people in front and the scores together back to front,
 * and keeps the game as the booth's one memory.
 */
import { backdrop } from '../../../src/northpole/diorama';
import type { NorthPoleSquare } from '../../../src/northpole/square';
import { theme } from '../../../src/northpole/theme';
import { blob, type Ctx } from './brushes';
import { backWall, counter, COUNTER, frame, ground } from './gallery';
import { advance, type Game, newGame, prizeFor, PRIZES } from './game';
import { pops, restingAim, resultCard, scoreboard, sights } from './hud';
import { attendant, corkGun, gunAngle, moodOf, muzzle, polarBear } from './shooter';
import { hitAt, LEFT, RIGHT, targetsAt } from './targets';
import { tin, uprightness } from './tins';

let game: Game | undefined;

/** Where the sights are: under the pointer, where the arrows put them, or drifting at rest. */
export function aimOf(game: Game, size: number, time: number, pointer?: { x: number; y: number }) {
  if (pointer) return { x: (pointer.x / size) * 100, y: (pointer.y / size) * 100 };
  const { aim } = game;
  const untouched = aim.x === newGame(0).aim.x && aim.y === newGame(0).aim.y;
  return game.phase === 'idle' && untouched ? restingAim(time) : aim;
}

/** A few flakes drifting down over the gallery, each at its own pace. */
function snowfall(ctx: Ctx, time: number): void {
  ctx.fillStyle = theme.colors.snow;
  ctx.globalAlpha = 0.8;
  for (let n = 0; n < 16; n++) {
    const fall = (time / (5200 + n * 310) + n * 0.37) % 1;
    blob(ctx, (((n * 23 + Math.sin(time / 1300 + n) * 3) % 100) + 100) % 100, fall * 100, 0.45);
  }
  ctx.globalAlpha = 1;
}

const booth: NorthPoleSquare = {
  id: 'tommyd-commits',
  name: 'Shooting Gallery',
  description:
    'A North Pole shooting gallery: pop tin stars, ducks and bullseyes with a cork gun for points and prizes.',
  stall: { shape: 'stall', roof: 'berry', trim: 'snow' },
  draw(ctx, size, time, pointer, keys) {
    game = advance(game ?? newGame(time), time, pointer, size, keys);
    const seconds = (time - game.start) / 1000;
    const aim = aimOf(game, size, time, pointer);
    const locked = hitAt(game.knocks, seconds, time, aim.x, aim.y);
    const angle = gunAngle(aim);
    const won = game.phase === 'ended' ? prizeFor(game.score) : undefined;
    ctx.save();
    ctx.scale(size / 100, size / 100);
    ctx.beginPath();
    ctx.rect(0, 0, 100, 100);
    ctx.clip();
    backdrop(ctx);
    ground(ctx);
    backWall(ctx, time);
    ctx.save();
    ctx.beginPath();
    ctx.rect(LEFT, 18, RIGHT - LEFT, COUNTER - 18);
    ctx.clip();
    for (const target of targetsAt(seconds)) {
      const aimed = locked?.lane === target.lane && locked.slot === target.slot;
      tin(ctx, target, uprightness(game.knocks, target, time), aimed, time);
    }
    ctx.restore();
    frame(ctx, time);
    counter(ctx);
    polarBear(ctx, won === PRIZES.at(0), time);
    attendant(ctx, moodOf(game.pops, game.phase === 'ended', time), aim, time);
    corkGun(ctx, angle, game.pops.at(-1)?.at, time);
    pops(ctx, game, muzzle(angle), time);
    if (game.phase !== 'ended') sights(ctx, aim, locked !== undefined, time);
    scoreboard(ctx, game, time);
    resultCard(ctx, game);
    snowfall(ctx, time);
    ctx.restore();
  },
};

export default booth;
