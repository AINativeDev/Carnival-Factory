/**
 * The two podcast hosts on the screen, in black and white: generic
 * characters in headphones at their microphones, taking turns to talk, the
 * one talking leaning in and waving a hand, with sound waves rising from the
 * mic as big as the audience hears it. No real people's faces or names.
 */
import { theme } from '../../../src/northpole/theme';
import { blob, type Ctx } from './brushes';

const { colors } = theme;

/** How long each host talks before the other takes over, in seconds. */
export const TURN = 3.2;

/** How much bigger than their sketch the hosts stand on the screen. */
const HOST_SCALE = 1.3;

/** Which host is talking `seconds` into the episode: 0 on the left, 1 on the right. */
export function speakerAt(seconds: number): 0 | 1 {
  return Math.floor(Math.max(0, seconds) / TURN) % 2 === 0 ? 0 : 1;
}

/** How wide open a talking host's mouth is, from 0 to 1: a quick, uneven chatter. */
export function mouthAt(seconds: number): number {
  const chatter = Math.abs(Math.sin(seconds * 9) * Math.sin(seconds * 3.3 + 1));
  return Math.min(1, chatter * 1.3);
}

/** One host at (x, y), the foot of their mic: `style` tells their hair apart, `talking` from 0 to 1. */
function host(
  ctx: Ctx,
  x: number,
  y: number,
  style: 0 | 1,
  talking: number,
  seconds: number,
  facing: -1 | 1,
): void {
  const lean = talking * 0.8 * facing + Math.sin(seconds * 1.3 + style) * 0.2;
  const head = { x: x - facing * 4 + lean, y: y - 15 + Math.sin(seconds * 2 + style * 2) * 0.25 };
  // Shoulders and shirt.
  ctx.fillStyle = style === 0 ? colors.slabShade : colors.mountainFar;
  ctx.beginPath();
  ctx.ellipse(head.x - lean * 0.4, y - 4, 6.5, 6, 0, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = colors.snowShade;
  ctx.fillRect(head.x - 1, y - 10, 2, 2);
  // The head.
  ctx.fillStyle = colors.snowShade;
  blob(ctx, head.x, head.y, 3.6, 4.1);
  ctx.fillStyle = colors.ink;
  if (style === 0) {
    // Short, neat hair.
    ctx.beginPath();
    ctx.ellipse(head.x, head.y - 1.4, 3.8, 3, 0, Math.PI, 0);
    ctx.fill();
  } else {
    // A woolly beanie with a turned-up brim.
    ctx.fillStyle = colors.slab;
    ctx.beginPath();
    ctx.ellipse(head.x, head.y - 1.6, 3.9, 3.8, 0, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = colors.snow;
    ctx.fillRect(head.x - 3.9, head.y - 2.2, 7.8, 1.3);
  }
  // Eyes on the mic, and a mouth that moves while they talk.
  ctx.fillStyle = colors.ink;
  blob(ctx, head.x + facing * 1.4, head.y + 0.2, 0.45);
  blob(ctx, head.x + facing * 3, head.y + 0.2, 0.4);
  ctx.fillStyle = colors.shadow;
  blob(ctx, head.x + facing * 2.1, head.y + 2.2, 0.9, 0.25 + talking * 0.8);
  // Headphones: the band over the top and a cup on each side.
  ctx.strokeStyle = colors.ink;
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.arc(head.x, head.y - 0.5, 4.3, Math.PI * 1.1, Math.PI * 1.9);
  ctx.stroke();
  ctx.fillStyle = colors.ink;
  blob(ctx, head.x - facing * 3.8, head.y + 0.4, 1.3, 1.8);
  // A hand that waves while they talk.
  if (talking > 0) {
    ctx.fillStyle = colors.snowShade;
    blob(ctx, head.x + facing * 6, y - 7 - Math.abs(Math.sin(seconds * 4)) * 2.5 * talking, 1.2);
  }
  // The mic on its stand.
  ctx.strokeStyle = colors.ink;
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x, y - 9);
  ctx.lineTo(head.x + facing * 3.6, head.y + 3);
  ctx.stroke();
  ctx.fillStyle = colors.shadow;
  blob(ctx, head.x + facing * 3.9, head.y + 3.2, 1.1, 1.6);
}

/** Sound waves rising from the talker's mic, as many and as big as `level` from 0 to 1. */
function waves(ctx: Ctx, x: number, y: number, level: number, seconds: number, facing: -1 | 1) {
  ctx.strokeStyle = colors.snow;
  ctx.lineWidth = 0.6;
  const count = 1 + Math.round(level * 3);
  for (let n = 0; n < count; n++) {
    const grow = (seconds * 1.4 + n / count) % 1;
    ctx.globalAlpha = (1 - grow) * 0.8;
    ctx.beginPath();
    const r = 1.5 + grow * (3 + level * 8);
    ctx.arc(x, y, r, facing > 0 ? -0.9 : Math.PI - 0.6, facing > 0 ? 0.6 : Math.PI + 0.9);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

/** Both hosts at their desk, `deskY` down the drawing, the talker's waves as loud as `level`. */
export function hosts(ctx: Ctx, cx: number, deskY: number, seconds: number, level: number): void {
  const talker = speakerAt(seconds);
  const mouth = mouthAt(seconds);
  ctx.save();
  // Drawn at their own scale, so the hosts fill the screen as its heroes.
  ctx.translate(cx, deskY);
  ctx.scale(HOST_SCALE, HOST_SCALE);
  const seats: [number, 0 | 1, -1 | 1][] = [
    [-9, 0, 1],
    [9, 1, -1],
  ];
  for (const [x, style, facing] of seats) {
    host(ctx, x, 0, style, talker === style ? mouth : 0, seconds, facing);
  }
  const facing = talker === 0 ? 1 : -1;
  waves(ctx, -facing * 7, -12, level, seconds, facing);
  // The desk they share, in front of them.
  ctx.fillStyle = colors.ink;
  ctx.fillRect(-22, 0, 44, 3);
  ctx.fillStyle = colors.slabShade;
  ctx.fillRect(-22, 0, 44, 0.6);
  ctx.restore();
}
