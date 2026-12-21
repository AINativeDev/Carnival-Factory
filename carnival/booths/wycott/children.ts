/**
 * The two children who serve behind the counter: a girl in a dirndl and a boy
 * in lederhosen and an alpine hat. They dance all the time, each to their own
 * beat, watch the pointer, and lift a jug of milk when a mug is picked.
 */
import type { Point } from '../../../src/northpole/diorama';
import { theme } from '../../../src/northpole/theme';

const { colors } = theme;

/** Which child: their dress, skin, hair and the beat they dance to. */
interface Dancer {
  dress: 'dirndl' | 'lederhosen';
  skin: string;
  hair: string;
  beat: number;
}

/** The girl, then the boy, left to right behind the counter. */
export const DANCERS_DRESS: readonly Dancer[] = [
  { dress: 'dirndl', skin: colors.horizon, hair: colors.gold, beat: 0 },
  { dress: 'lederhosen', skin: colors.gingerbread, hair: colors.cocoa, beat: 1.7 },
];

/** How far a dancer's eyes turn toward the pointer at `x`, from -1 to 1, or 0 with no pointer. */
export function lookToward(foot: Point, x: number | undefined): number {
  if (x === undefined) return 0;
  return Math.max(-1, Math.min(1, (x - foot.x) / 25));
}

function blob(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

/** An arm from the shoulder at (x, y), `angle` radians from hanging down, ending in a hand. */
function arm(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  sleeve: string,
  skin: string,
) {
  const hx = x + Math.sin(angle) * 4;
  const hy = y + Math.cos(angle) * 4;
  ctx.strokeStyle = sleeve;
  ctx.lineWidth = 1.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(hx, hy);
  ctx.stroke();
  ctx.fillStyle = skin;
  blob(ctx, hx, hy, 0.75, 0.75);
  return { x: hx, y: hy };
}

/** A milk jug held up at `hand`, tipping toward the side the mug is on. */
function jug(ctx: CanvasRenderingContext2D, hand: Point, side: number) {
  ctx.save();
  ctx.translate(hand.x, hand.y);
  ctx.rotate(side * 0.5);
  ctx.fillStyle = colors.cream;
  ctx.fillRect(-1.2, -3, 2.4, 3);
  ctx.fillStyle = colors.snowShade;
  ctx.fillRect(0.4, -3, 0.8, 3);
  ctx.fillStyle = colors.berry;
  ctx.fillRect(-1.2, -2, 2.4, 0.5);
  ctx.restore();
}

/** The body below the waist and above it: a dirndl's skirt and apron, or lederhosen and braces. */
function outfit(ctx: CanvasRenderingContext2D, dancer: Dancer) {
  ctx.fillStyle = colors.snow;
  ctx.fillRect(-1.7, -5, 1.2, 5);
  ctx.fillRect(0.5, -5, 1.2, 5);
  if (dancer.dress === 'dirndl') {
    ctx.fillStyle = colors.berry;
    ctx.beginPath();
    ctx.moveTo(-2.2, -10);
    ctx.lineTo(2.2, -10);
    ctx.lineTo(3.6, -4.5);
    ctx.lineTo(-3.6, -4.5);
    ctx.fill();
    ctx.fillStyle = colors.snowLit;
    ctx.fillRect(-1.3, -9.5, 2.6, 4.6);
    ctx.fillStyle = colors.pine;
    ctx.fillRect(-2.2, -14, 4.4, 4.2);
    ctx.fillStyle = colors.cream;
    ctx.fillRect(-0.6, -14, 1.2, 3);
    return;
  }
  ctx.fillStyle = colors.cream;
  ctx.fillRect(-2.2, -14, 4.4, 4.5);
  ctx.fillStyle = colors.wood;
  ctx.fillRect(-2.3, -10, 4.6, 4.2);
  ctx.fillRect(-2.3, -14, 0.8, 4.2);
  ctx.fillRect(1.5, -14, 0.8, 4.2);
  ctx.fillRect(-2.3, -12.6, 4.6, 0.7);
}

/** The head: face, rosy cheeks, a smile, eyes on the pointer, and braids or an alpine hat. */
function head(ctx: CanvasRenderingContext2D, dancer: Dancer, look: number) {
  ctx.fillStyle = dancer.hair;
  if (dancer.dress === 'dirndl') {
    blob(ctx, -2.6, -14.2, 0.9, 1.8);
    blob(ctx, 2.6, -14.2, 0.9, 1.8);
  }
  ctx.fillStyle = dancer.skin;
  blob(ctx, 0, -16.6, 2.6, 2.7);
  ctx.fillStyle = dancer.hair;
  ctx.beginPath();
  ctx.ellipse(0, -17.6, 2.7, 1.9, 0, Math.PI, 0);
  ctx.fill();
  if (dancer.dress === 'lederhosen') {
    ctx.fillStyle = colors.pine;
    ctx.fillRect(-3.4, -19, 6.8, 0.9);
    ctx.beginPath();
    ctx.moveTo(-2.2, -19);
    ctx.lineTo(-1.4, -21.6);
    ctx.lineTo(1.6, -21.6);
    ctx.lineTo(2.2, -19);
    ctx.fill();
    ctx.fillStyle = colors.gold;
    ctx.fillRect(1.4, -23, 0.5, 3);
  }
  ctx.fillStyle = colors.ink;
  blob(ctx, -0.9 + look * 0.5, -16.6, 0.35, 0.45);
  blob(ctx, 0.9 + look * 0.5, -16.6, 0.35, 0.45);
  ctx.fillStyle = colors.berry;
  ctx.globalAlpha = 0.35;
  blob(ctx, -1.6, -15.6, 0.6, 0.4);
  blob(ctx, 1.6, -15.6, 0.6, 0.4);
  ctx.globalAlpha = 1;
  ctx.strokeStyle = colors.ink;
  ctx.lineWidth = 0.3;
  ctx.beginPath();
  ctx.arc(look * 0.4, -15.6, 0.9, 0.2, Math.PI - 0.2);
  ctx.stroke();
}

/**
 * One child dancing on `foot`: a hop and a sway to their beat, arms swinging
 * in turn, faster when `joy` is up, and a jug held out toward `serving`'s
 * side (-1 left, 1 right) while they pour.
 */
export function drawChild(
  ctx: CanvasRenderingContext2D,
  foot: Point,
  dancer: Dancer,
  time: number,
  look: number,
  serving: number,
  joy: number,
) {
  const pace = 300 / (1 + joy);
  const step = time / pace + dancer.beat;
  const hop = Math.abs(Math.sin(step)) * (1.2 + joy);
  ctx.save();
  ctx.translate(foot.x, foot.y - hop);
  ctx.rotate(Math.sin(step / 2) * 0.1);
  outfit(ctx, dancer);
  const swing = Math.sin(step);
  const left = arm(ctx, -2.3, -13.4, -Math.PI * (0.55 + 0.35 * swing), colors.cream, dancer.skin);
  const right = arm(ctx, 2.3, -13.4, Math.PI * (0.55 - 0.35 * swing), colors.cream, dancer.skin);
  if (serving !== 0) jug(ctx, serving < 0 ? left : right, serving);
  head(ctx, dancer, look);
  ctx.restore();
}
