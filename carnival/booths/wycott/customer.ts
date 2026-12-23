/**
 * The customer waiting at the front: a little elf in a coat whose colour
 * changes with every order, bobbing as they wait and jumping for joy when
 * served, with their order in a bubble above: the mug and the flavour they want.
 */
import { shadow } from '../../../src/northpole/diorama';
import { theme } from '../../../src/northpole/theme';
import { type Game, orderFor } from './game';
import { CUSTOMER } from './layout';
import { drawMug, FLAVOURS, flavourMark } from './mugs';

const { colors } = theme;

/** The coats customers wear, one after another. */
const COATS = [colors.mint, colors.violet, colors.berry, colors.gold] as const;

/** How long, in ms, a served customer jumps for joy. */
const JOY_MS = 700;

/** How high the customer is off the snow at `time`: a gentle bob, or a jump just after being served. */
export function customerLift(time: number, servedAt: number): number {
  const since = time - servedAt;
  if (since >= 0 && since < JOY_MS) return Math.sin((since / JOY_MS) * Math.PI) * 5;
  return Math.abs(Math.sin(time / 520)) * 0.6;
}

function bubble(ctx: CanvasRenderingContext2D, game: Game, time: number) {
  const order = orderFor(game.orders);
  const sway = Math.sin(time / 900) * 0.6;
  const x = 8;
  const y = 30 + sway;
  ctx.fillStyle = colors.shadow;
  ctx.globalAlpha = 0.25;
  ctx.beginPath();
  ctx.roundRect(x + 0.8, y + 0.8, 29, 14, 4);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = colors.surface;
  ctx.beginPath();
  ctx.roundRect(x, y, 29, 14, 4);
  ctx.moveTo(x + 15, y + 14);
  ctx.lineTo(CUSTOMER.x - 1, CUSTOMER.y - 21);
  ctx.lineTo(x + 20, y + 14);
  ctx.fill();
  drawMug(ctx, { x: x + 8, y: y + 12.2 }, order.mug, 1.7, 0, false);
  ctx.fillStyle = colors.snow;
  ctx.fillRect(x + 15, y + 6.6, 3, 0.8);
  ctx.fillRect(x + 16.1, y + 5.5, 0.8, 3);
  // The flavour on a token in its jar's lid colour, so it reads against the dark bubble.
  ctx.fillStyle = FLAVOURS[order.flavour]?.lid ?? colors.gold;
  ctx.beginPath();
  ctx.arc(x + 23.5, y + 7, 4.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = colors.cream;
  ctx.beginPath();
  ctx.arc(x + 23.5, y + 7, 3.5, 0, Math.PI * 2);
  ctx.fill();
  flavourMark(ctx, x + 23.5, y + 7, 4.6, order.flavour);
}

/** The customer at the front with their order, and the bubble once there's someone to serve. */
export function drawCustomer(ctx: CanvasRenderingContext2D, game: Game, time: number) {
  const coat = COATS[game.orders % COATS.length] ?? colors.mint;
  const lift = customerLift(time, game.servedAt);
  const { x } = CUSTOMER;
  shadow(ctx, x, CUSTOMER.y, 9 - lift * 0.6);
  const y = CUSTOMER.y - lift;
  ctx.fillStyle = colors.ink;
  ctx.fillRect(x - 2.4, y - 2.5, 1.8, 2.5);
  ctx.fillRect(x + 0.6, y - 2.5, 1.8, 2.5);
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.moveTo(x - 2.6, y - 11);
  ctx.lineTo(x + 2.6, y - 11);
  ctx.lineTo(x + 4, y - 2);
  ctx.lineTo(x - 4, y - 2);
  ctx.fill();
  ctx.fillStyle = colors.snow;
  ctx.fillRect(x - 4, y - 3, 8, 1.2);
  ctx.fillStyle = colors.berry;
  ctx.fillRect(x - 2.8, y - 11.4, 5.6, 1.3);
  ctx.fillStyle = colors.horizon;
  ctx.beginPath();
  ctx.arc(x, y - 13.6, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = colors.ink;
  ctx.beginPath();
  ctx.arc(x - 0.9, y - 13.8, 0.35, 0, Math.PI * 2);
  ctx.arc(x + 0.9, y - 13.8, 0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.moveTo(x - 2.8, y - 15);
  ctx.lineTo(x + 2.8, y - 15);
  ctx.lineTo(x + 3.5 + Math.sin(time / 600), y - 20);
  ctx.fill();
  ctx.fillStyle = colors.snow;
  ctx.fillRect(x - 3, y - 15.6, 6, 1.2);
  ctx.beginPath();
  ctx.arc(x + 3.5 + Math.sin(time / 600), y - 20, 0.9, 0, Math.PI * 2);
  ctx.fill();
  if (game.phase !== 'done') bubble(ctx, game, time);
}
