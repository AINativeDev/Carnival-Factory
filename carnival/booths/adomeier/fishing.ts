/**
 * The fishing on the ice, back to front: every hole, each chair with its rod
 * and line down to its bobber, the visitor in their chair with their stout,
 * a landed fish held up on the line, and the fish that leap on their own.
 */
import { canvasFont, theme } from '../../../src/northpole/theme';
import { landed, reeledIn, rodPose } from './angling';
import { stout } from './barrels';
import { chair, rodTip } from './chairs';
import { drawnLength, fish } from './fish';
import { biting, type Game } from './game';
import { hole, leap, leapAt, ripple, bobber, bobberAt } from './lake';
import { BARRELS, CHAIRS, chairAt, HOLES } from './layout';
import { blob, type Ctx, lettering } from './brushes';
import { catchCard } from './hud';

const { colors } = theme;

/** The holes in the order they are drawn: the furthest back first. */
const BACK_TO_FRONT = HOLES.map((at, k) => ({ at, k })).sort((a, b) => a.at.y - b.at.y);

/** The visitor's hole: its ripples after a jig and while a fish bites. */
function stir(ctx: Ctx, game: Game, k: number, time: number) {
  const at = HOLES.at(k);
  const { line } = game;
  if (!at || !line) return;
  ripple(ctx, at, (time - line.jig) / 900);
  if (line.bite !== undefined && time >= line.bite) {
    ripple(ctx, at, ((time - line.bite) % 600) / 600);
    ripple(ctx, at, ((time - line.bite + 300) % 600) / 600);
  }
  if (!biting(line, time)) return;
  // A little bubble by the hole, so a bite reads even when the bobber is tiny.
  const bob = Math.sin(time / 160) * 0.3;
  blob(ctx, at.x + 3.6, at.y - 6 + bob, 1.6, 1.6, colors.cream);
  lettering(
    ctx,
    '!',
    { x: at.x + 3.6, y: at.y - 5.9 + bob },
    0.2,
    canvasFont('small', 'bold'),
    colors.berry,
    3,
  );
}

/** The fish the visitor just landed, dangling from their rod tip, and the card that names it. */
function catchOnLine(ctx: Ctx, game: Game, time: number) {
  const caught = landed(game, time);
  if (!caught || game.chair === undefined || game.line) return;
  const tip = rodTip(game.chair, 4, true);
  const length = drawnLength(caught.fish.inches);
  const swing = Math.sin(time / 260) * 0.25;
  ctx.strokeStyle = colors.snowLit;
  ctx.lineWidth = 0.12;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.lineTo(tip.x + swing, tip.y + 1);
  ctx.stroke();
  const middle = { x: tip.x + swing * 2, y: tip.y + 1 + length / 2 };
  fish(ctx, caught.fish.species, middle, length, -Math.PI / 2 + swing, Math.sin(time / 120));
  catchCard(ctx, caught.fish, caught.age);
}

/** Everything on the ice, at `time`. */
export function fishing(ctx: Ctx, game: Game, time: number) {
  for (const at of HOLES) hole(ctx, at);
  const seat = game.stout !== undefined ? game.chair : undefined;
  const hovered = game.look && chairAt(game.look);
  const pose = rodPose(game, time);
  for (const { k } of BACK_TO_FRONT) {
    const mine = k === seat;
    const lift = mine ? pose.lift : 0;
    const dip = mine ? pose.dip : 0;
    // On a jig the bobber hops up a little with the rod.
    const hop = mine && pose.lift > 0 ? pose.lift * 0.3 : 0;
    // A landed fish has the line out of the water, so its line and bobber go with it.
    const out = mine && reeledIn(game, time);
    const floatAt = out ? undefined : bobberAt(k, time, dip, hop);
    const band = BARRELS.at(game.stout ?? 0)?.band ?? colors.gold;
    const sitter = mine ? { chair: k, lift, look: game.look } : undefined;
    chair(ctx, k, floatAt, hovered === k, sitter, time);
    if (mine) stir(ctx, game, k, time);
    if (!out) bobber(ctx, k, time, dip, hop);
    const seatAt = CHAIRS.at(k);
    if (mine && seatAt) stout(ctx, { x: seatAt.x - 3.6, y: seatAt.y + 0.8 }, band, 1);
  }
  const jump = leapAt(time);
  if (jump && jump.k !== seat) leap(ctx, jump.k, jump.through, jump.species);
  catchOnLine(ctx, game, time);
}
