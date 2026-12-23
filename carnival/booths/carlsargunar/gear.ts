/**
 * The tools a developer keeps within reach: a desk lamp whose light follows
 * the pointer, a mug of coffee, a rubber duck that turns to look at the
 * pointer, a little potted pine and sticky notes on the monitor's frame.
 */
import { glow, iso, type Point, pine } from '../../../src/northpole/diorama';
import { theme } from '../../../src/northpole/theme';
import { type Ctx, disc, face, onFace } from './brushes';
import { DESK_TOP, SCREEN } from './screens';

const { colors } = theme;

/** The top of the mug, where its steam rises from. */
export const MUG_TOP: Point = { x: 64, y: 55.2 };
/** Where the lamp's light falls when nobody points anywhere: on the keyboard. */
const KEYS: Point = { x: 52, y: 53 };
/** Where the lamp's pole stands on the desk, and the joint its arm bends at. */
const LAMP_FOOT = iso(-19, -11, DESK_TOP);
const ELBOW: Point = { x: LAMP_FOOT.x + 3, y: LAMP_FOOT.y - 15 };

/** The mug of coffee at the front right of the desk, its handle on the shaded side. */
export function mug(ctx: Ctx) {
  const { x, y } = MUG_TOP;
  ctx.fillStyle = colors.shadow;
  ctx.globalAlpha = 0.3;
  ctx.beginPath();
  ctx.ellipse(x + 0.8, y + 4.2, 2.4, 0.9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.strokeStyle = colors.snowShade;
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  ctx.arc(x + 1.9, y + 2, 1.1, -Math.PI / 2, Math.PI / 2);
  ctx.stroke();
  ctx.fillStyle = colors.cream;
  ctx.fillRect(x - 1.8, y, 3.6, 4);
  face(ctx, colors.snowShade, [
    { x: x + 0.4, y },
    { x: x + 1.8, y },
    { x: x + 1.8, y: y + 4 },
    { x: x + 0.4, y: y + 4 },
  ]);
  ctx.fillStyle = colors.berry;
  ctx.fillRect(x - 1.8, y + 1.5, 3.6, 0.8);
  ctx.beginPath();
  ctx.ellipse(x, y + 4, 1.8, 0.6, 0, 0, Math.PI);
  ctx.fillStyle = colors.snowShade;
  ctx.fill();
  disc(ctx, x, y, 1.8, colors.cream);
  ctx.fillStyle = colors.cocoa;
  ctx.beginPath();
  ctx.ellipse(x, y + 0.1, 1.5, 0.55, 0, 0, Math.PI * 2);
  ctx.fill();
}

/** The rubber duck at the right end of the desk, bobbing, turned to the pointer when there is one. */
export function duck(ctx: Ctx, time: number, here: Point | undefined) {
  const at = iso(15, -7, DESK_TOP);
  const facing = here && here.x < at.x ? -1 : 1;
  ctx.save();
  ctx.translate(at.x, at.y);
  ctx.rotate(0.08 * Math.sin(time / 500));
  ctx.scale(facing, 1);
  ctx.fillStyle = colors.shadow;
  ctx.globalAlpha = 0.3;
  ctx.beginPath();
  ctx.ellipse(0.6, 0, 2.6, 0.8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = colors.gold;
  ctx.beginPath();
  ctx.ellipse(0, -1.3, 2.4, 1.4, 0, 0, Math.PI * 2);
  ctx.fill();
  disc(ctx, 0.9, -3.4, 1.3, colors.gold);
  disc(ctx, 0.5, -3.8, 0.5, colors.glow, 0.7);
  face(ctx, colors.gingerbread, [
    { x: 2, y: -3.6 },
    { x: 3.2, y: -3.2 },
    { x: 2, y: -2.8 },
  ]);
  disc(ctx, 1.4, -3.7, 0.25, colors.ink);
  ctx.restore();
}

/** The desk lamp, its shade turned to `target`, with its warm light falling there. */
export function lamp(ctx: Ctx, time: number, target: Point | undefined) {
  const spot = target ?? { x: KEYS.x + 2 * Math.sin(time / 2_600), y: KEYS.y };
  const head = { x: ELBOW.x + 5, y: ELBOW.y + 2 };
  const toward = Math.atan2(spot.y - head.y, spot.x - head.x);
  ctx.fillStyle = colors.glow;
  ctx.globalAlpha = 0.1;
  ctx.beginPath();
  ctx.moveTo(head.x, head.y);
  ctx.lineTo(spot.x - 6, spot.y);
  ctx.lineTo(spot.x + 6, spot.y);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;
  glow(ctx, spot.x, spot.y, 9, 0.9);
  ctx.strokeStyle = colors.ink;
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(LAMP_FOOT.x, LAMP_FOOT.y - 0.5);
  ctx.lineTo(ELBOW.x, ELBOW.y);
  ctx.lineTo(head.x, head.y);
  ctx.stroke();
  ctx.fillStyle = colors.ink;
  ctx.beginPath();
  ctx.ellipse(LAMP_FOOT.x, LAMP_FOOT.y - 0.3, 2.2, 0.9, 0, 0, Math.PI * 2);
  ctx.fill();
  disc(ctx, ELBOW.x, ELBOW.y, 0.6, colors.gold);
  ctx.save();
  ctx.translate(head.x, head.y);
  ctx.rotate(toward - Math.PI / 2);
  face(ctx, colors.gold, [
    { x: -1, y: -1 },
    { x: 1, y: -1 },
    { x: 2.6, y: 2.6 },
    { x: -2.6, y: 2.6 },
  ]);
  face(
    ctx,
    colors.shadow,
    [
      { x: 0, y: -1 },
      { x: 1, y: -1 },
      { x: 2.6, y: 2.6 },
      { x: 0, y: 2.6 },
    ],
    0.25,
  );
  disc(ctx, 0, 2.6, 1.4, colors.glow);
  ctx.restore();
}

/** The little pine in a pot at the back right of the desk, as good as a houseplant. */
export function pottedPine(ctx: Ctx) {
  const at = iso(13.5, -11, DESK_TOP);
  pine(ctx, at.x, at.y - 2, 8);
  face(ctx, colors.gingerbread, [
    { x: at.x - 1.6, y: at.y - 2.2 },
    { x: at.x + 1.6, y: at.y - 2.2 },
    { x: at.x + 1.2, y: at.y },
    { x: at.x - 1.2, y: at.y },
  ]);
}

/** Sticky notes on the monitor's frame, each lifting a little in a draught. */
export function stickyNotes(ctx: Ctx, time: number) {
  onFace(ctx, SCREEN.gx + SCREEN.w, SCREEN.gy, SCREEN.top, () => {
    const notes = [colors.gold, colors.mint] as const;
    notes.forEach((note, n) => {
      const lift = 0.3 * Math.sin(time / 800 + n * 2);
      face(ctx, note, [
        { x: -0.2, y: 2 + n * 3.4 },
        { x: 2.6, y: 2 + n * 3.4 },
        { x: 2.6 + lift, y: 4.8 + n * 3.4 },
        { x: 0, y: 4.8 + n * 3.4 },
      ]);
      ctx.fillStyle = colors.ink;
      ctx.globalAlpha = 0.4;
      ctx.fillRect(0.5, 3 + n * 3.4, 1.6, 0.25);
      ctx.fillRect(0.5, 3.7 + n * 3.4, 1.1, 0.25);
      ctx.globalAlpha = 1;
    });
  });
}
