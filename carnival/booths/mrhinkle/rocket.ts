/**
 * The stubby cream rocket from the logo, with its gingerbread porthole and
 * fins, its gingerbread flame shimmering gently while it burns, the soft
 * plume of sparkling snow it kicks up at liftoff and the trail it leaves
 * among the stars.
 */
import { glow, type Point } from '../../../src/northpole/diorama';
import { theme } from '../../../src/northpole/theme';
import { blob, type Ctx, disc, face, pts, sparkle } from './brushes';
import { ASCENT, behind, PAD, rocketAt, type RocketPose } from './flight';

const { colors } = theme;

/** How much bigger than its drawn shape the rocket stands, so it fills the A. */
const ROCKET_SCALE = 1.22;

/** How long, in ms, the plume of snow at liftoff takes to billow out and settle. */
const PLUME_FOR = 2_600;

/** Where the nozzle sits below the rocket's middle, in its drawn shape. */
const NOZZLE = 8.3;

/** How far the flame reaches past the nozzle, longer the harder it burns, flickering only a little. */
function flameReach(thrust: number, time: number) {
  return (4 + 7 * thrust) * (1 + 0.07 * Math.sin(time / 170) + 0.04 * Math.sin(time / 90));
}

/** The far tip of the flame on the square, so the loop can be kept low enough to show all of it. */
export function flameTip(pose: RocketPose, time: number): Point {
  return behind(pose, (NOZZLE + flameReach(pose.thrust, time)) * ROCKET_SCALE);
}

/** The soft glow round the exhaust while the rocket burns: where it sits and how far it reaches. */
export function exhaustGlow(pose: RocketPose): Point & { r: number } {
  return { ...behind(pose, 14), r: 8 };
}

/** The flame under the nozzle, shimmering gently as it burns. */
function flame(ctx: Ctx, thrust: number, time: number) {
  const reach = flameReach(thrust, time);
  const sway = 0.3 * Math.sin(time / 160);
  const tongue = (scale: number, colour: string) => {
    face(
      ctx,
      colour,
      pts(
        -2.4 * scale,
        NOZZLE,
        2.4 * scale,
        NOZZLE,
        1.6 * scale + sway,
        NOZZLE + reach * scale * 0.55,
        sway,
        NOZZLE + reach * scale,
      ),
    );
  };
  tongue(1, colors.gingerbread);
  tongue(0.7, colors.lantern);
  tongue(0.4, colors.glow);
}

/** The rocket's body, fins and porthole, its middle at the origin, pointing up. */
function body(ctx: Ctx) {
  face(ctx, colors.gingerbread, pts(-3.6, 0.5, -7.2, 4.8, -7, 10, -3.4, 7.2));
  face(ctx, colors.wood, pts(3.6, 0.5, 7.2, 4.8, 7, 10, 3.4, 7.2));
  face(ctx, colors.slabShade, pts(-2.2, 7, 2.2, 7, 1.7, 8.6, -1.7, 8.6));
  ctx.fillStyle = colors.cream;
  ctx.beginPath();
  ctx.moveTo(0, -12.5);
  ctx.bezierCurveTo(3.4, -9, 4.9, -2, 4.3, 7.4);
  ctx.lineTo(-4.3, 7.4);
  ctx.bezierCurveTo(-4.9, -2, -3.4, -9, 0, -12.5);
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = colors.shadow;
  ctx.globalAlpha = 0.22;
  ctx.fillRect(1.2, -13, 5, 21);
  ctx.globalAlpha = 1;
  ctx.fillStyle = colors.snowLit;
  ctx.fillRect(-5, -13, 2.2, 21);
  ctx.restore();
  disc(ctx, 0, -2, 2.8, colors.cocoa);
  disc(ctx, 0, -2, 2.3, colors.gingerbread);
  disc(ctx, -0.8, -2.8, 0.7, colors.snowLit, 0.8);
  face(ctx, colors.gingerbread, pts(-0.9, 1.5, 0.9, 1.5, 0.7, 9.6, -0.7, 9.6));
}

/** The rocket at `pose`, with its flame when it burns and a soft halo when the pointer is on it at rest. */
export function rocket(ctx: Ctx, pose: RocketPose, time: number, hovered: boolean) {
  if (hovered) glow(ctx, pose.x, pose.y, 13, 0.9 + 0.1 * Math.sin(time / 400));
  if (pose.thrust > 0) {
    const halo = exhaustGlow(pose);
    glow(ctx, halo.x, halo.y, halo.r, pose.thrust);
  }
  ctx.save();
  ctx.translate(pose.x, pose.y);
  ctx.rotate(pose.tilt);
  ctx.scale(ROCKET_SCALE, ROCKET_SCALE);
  if (pose.thrust > 0) flame(ctx, pose.thrust, time);
  body(ctx);
  ctx.restore();
}

/** The trail of sparkling snow the rocket leaves behind it, fading the further back it is. */
export function trail(ctx: Ctx, since: number) {
  for (let k = 1; k <= 7; k++) {
    const back = since - k * 110;
    if (back < 0) return;
    const p = rocketAt(back);
    if (p.thrust === 0) return;
    const fade = 1 - k / 8;
    const { x, y } = behind(p, 10);
    blob(ctx, x, y, 1.6 + k * 0.35, 1.3 + k * 0.3, colors.snow, 0.35 * fade);
    if (k % 2) sparkle(ctx, x + 1.5, y - 0.5, 0.9, colors.gold, 0.8 * fade);
  }
}

/** The soft plume of snow billowing out across the pad at liftoff, `since` ms after it. */
export function plume(ctx: Ctx, since: number) {
  if (since < 0 || since > PLUME_FOR) return;
  const u = since / PLUME_FOR;
  const fade =
    since < ASCENT / 3 ? since / (ASCENT / 3) : 1 - (since - ASCENT / 3) / (PLUME_FOR - ASCENT / 3);
  for (let k = 0; k < 9; k++) {
    const side = (k / 8) * 2 - 1;
    const spread = 4 + u * 16;
    const x = PAD.x + side * spread;
    const y = PAD.y + 11 - Math.abs(side) * 2 - u * 3 * (1 - Math.abs(side));
    blob(ctx, x, y, 3 + u * 3, 2 + u * 2, k % 2 ? colors.snow : colors.snowShade, 0.7 * fade);
    if (k % 3 === 0) sparkle(ctx, x, y - 3 - u * 4, 1.1, colors.glow, fade);
  }
}
