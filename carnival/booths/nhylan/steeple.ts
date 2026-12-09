/**
 * The church's baroque steeple on top of its tower: a dark onion dome, a
 * little lantern, a second onion, a spire and a gold ball. As the round is
 * played in time, the ball glows and golden notes circle the dome.
 */
import { glow, type Point } from '../../../src/northpole/diorama';
import { theme } from '../../../src/northpole/theme';

const { colors } = theme;

/** An onion dome standing on (x, y), `rx` round and `h` tall, lit on its left. */
function onion(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, h: number) {
  ctx.beginPath();
  ctx.moveTo(x - rx * 0.8, y);
  ctx.bezierCurveTo(x - rx * 1.5, y - h * 0.45, x - rx * 0.2, y - h * 0.6, x, y - h);
  ctx.bezierCurveTo(x + rx * 0.2, y - h * 0.6, x + rx * 1.5, y - h * 0.45, x + rx * 0.8, y);
  ctx.closePath();
  ctx.fillStyle = colors.night;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - rx * 0.8, y);
  ctx.bezierCurveTo(x - rx * 1.5, y - h * 0.45, x - rx * 0.2, y - h * 0.6, x, y - h);
  ctx.quadraticCurveTo(x - rx * 0.3, y - h * 0.4, x, y);
  ctx.closePath();
  ctx.fillStyle = colors.surface;
  ctx.fill();
}

/** The steeple standing on `top`: two onions and a lantern between, a spire and a gold ball; notes circle it as it fills. */
export function drawSteeple(ctx: CanvasRenderingContext2D, top: Point, time: number, fill: number) {
  const { x, y } = top;
  onion(ctx, x, y + 1, 5.5, 9);
  ctx.fillStyle = colors.cream;
  ctx.fillRect(x - 1.6, y - 11, 3.2, 3.4);
  ctx.fillStyle = colors.snowShade;
  ctx.fillRect(x + 0.4, y - 11, 1.2, 3.4);
  onion(ctx, x, y - 10.5, 2.6, 5);
  ctx.strokeStyle = colors.ink;
  ctx.lineWidth = 0.5;
  ctx.beginPath();
  ctx.moveTo(x, y - 15);
  ctx.lineTo(x, y - 21);
  ctx.stroke();
  ctx.fillStyle = colors.gold;
  ctx.beginPath();
  ctx.arc(x, y - 19, 0.9, 0, Math.PI * 2);
  ctx.fill();
  glow(ctx, x, y - 19, 3 + fill * 4, 0.4 + fill);
  // Glowing notes circling the steeple, one for every few points of the round.
  const notes = Math.round(fill * 8);
  for (let n = 0; n < notes; n++) {
    const a = time / 1400 + (n / notes) * Math.PI * 2;
    const nx = x + Math.cos(a) * 7;
    const ny = y - 8 + Math.sin(a) * 2.5;
    glow(ctx, nx, ny, 2, 0.8);
    ctx.fillStyle = colors.gold;
    ctx.beginPath();
    ctx.ellipse(nx, ny, 0.8, 0.6, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(nx + 0.5, ny - 2.6, 0.3, 2.6);
  }
}
