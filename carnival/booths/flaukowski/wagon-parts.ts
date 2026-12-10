/**
 * The wagon's smaller parts: its ornate brass wheels, the striped awning over
 * the storefront, the little door in its shaded end and the golden lanterns
 * that hang from its eaves, swinging gently and throwing warm light.
 */
import { iso, type Point } from '../../../src/northpole/diorama';
import { theme } from '../../../src/northpole/theme';
import { type Ctx, disc, face, halo, line } from './brushes';

const { colors } = theme;

/**
 * An ornate spoked wheel in the plane of the wagon's long side, its hub at
 * (gx, gy) resting on the snow, rimmed in `rim`: brass for the near wheels,
 * dark for the far ones half hidden behind the body.
 */
export function wheel(ctx: Ctx, gx: number, gy: number, rim: string, time: number) {
  const o = iso(gx, gy, 0);
  const hub = 4.6;
  ctx.save();
  // Maps (along the side, up) on to the screen, so circles lie flat on the wagon's side.
  ctx.transform(1, 0.5, 0, -1, o.x, o.y);
  ctx.strokeStyle = rim;
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.arc(0, hub, 4.3, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = colors.wood;
  ctx.lineWidth = 0.5;
  ctx.beginPath();
  ctx.arc(0, hub, 3.6, 0, Math.PI * 2);
  ctx.stroke();
  // The spokes turn a little back and forth, as if the wagon rocks in the wind.
  const rock = Math.sin(time / 2_400) * 0.08;
  ctx.strokeStyle = rim;
  ctx.lineWidth = 0.35;
  ctx.beginPath();
  for (let k = 0; k < 8; k++) {
    const a = rock + (k * Math.PI) / 4;
    ctx.moveTo(0, hub);
    ctx.lineTo(Math.cos(a) * 3.6, hub + Math.sin(a) * 3.6);
  }
  ctx.stroke();
  ctx.fillStyle = rim;
  ctx.beginPath();
  ctx.arc(0, hub, 0.9, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** How far the awning drops from the wall to its front edge, how far it reaches out at most, and how low its scallops hang. */
const AWNING = { drop: 2.5, reach: 3.25, scallop: 1.4 };

/**
 * The lowest height on the wall the awning hung from `z` hides, its
 * scallops at full reach included: anything on the storefront's shelves
 * must stay under it to be seen.
 */
export function awningHem(z: number) {
  return z - AWNING.drop - AWNING.reach - AWNING.scallop;
}

/** The violet and gold striped awning over the storefront at `gy`, from `z` on the wall, stirring slightly. */
export function awning(ctx: Ctx, gy: number, z: number, time: number) {
  const reach = AWNING.reach - 0.25 + Math.sin(time / 1_700) * 0.25;
  const low = z - AWNING.drop;
  for (let k = 0; k < 11; k++) {
    const u0 = -18 + k * 2.1;
    const u1 = u0 + 2.1;
    const colour = k % 2 ? colors.gold : colors.violet;
    face(ctx, colour, [
      iso(u0, gy, z),
      iso(u1, gy, z),
      iso(u1, gy + reach, low),
      iso(u0, gy + reach, low),
    ]);
    // A scalloped edge hangs from each stripe.
    const a = iso(u0, gy + reach, low);
    const b = iso(u1, gy + reach, low);
    face(ctx, colour, [a, b, { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 + AWNING.scallop }]);
  }
  face(
    ctx,
    colors.shadow,
    [iso(-18, gy, z), iso(5.1, gy, z), iso(5.1, gy, z - 1.2), iso(-18, gy, z - 1.2)],
    0.3,
  );
}

/** A rounded door with a round window in the wagon's shaded end at gx, with two steps down to the snow. */
export function endDoor(ctx: Ctx, gx: number, gy: number, lift: number) {
  const at = (d: number, z: number) => iso(gx, gy + d, z);
  face(ctx, colors.gold, [
    at(3.6, lift),
    at(8.4, lift),
    at(8.4, lift + 12.5),
    at(6, lift + 14),
    at(3.6, lift + 12.5),
  ]);
  face(ctx, colors.ink, [
    at(4, lift),
    at(8, lift),
    at(8, lift + 12),
    at(6, lift + 13.4),
    at(4, lift + 12),
  ]);
  const pane = at(6, lift + 9.5);
  disc(ctx, pane.x, pane.y, 1.3, colors.lantern, 0.85);
  for (const step of [0, 1]) {
    const z = lift - 2 - step * 2;
    face(ctx, colors.wood, [
      iso(gx, gy + 4, z),
      iso(gx + 1.5 + step * 1.5, gy + 4, z),
      iso(gx + 1.5 + step * 1.5, gy + 8, z),
      iso(gx, gy + 8, z),
    ]);
  }
}

/** A golden lantern hanging from `hook`, swinging slowly, its warm pool of light round it. */
export function lantern(ctx: Ctx, hook: Point, time: number, phase: number) {
  const swing = Math.sin(time / 1_500 + phase) * 0.9;
  const at = { x: hook.x + swing, y: hook.y + 4.5 };
  line(ctx, hook, at, colors.ink, 0.25, 0.7);
  halo(ctx, at.x, at.y + 1.5, 6, colors.lantern, 0.85 + 0.15 * Math.sin(time / 800 + phase));
  face(ctx, colors.gold, [
    { x: at.x - 1.3, y: at.y },
    { x: at.x + 1.3, y: at.y },
    { x: at.x + 1.6, y: at.y + 3.2 },
    { x: at.x - 1.6, y: at.y + 3.2 },
  ]);
  disc(ctx, at.x, at.y + 1.6, 1, colors.glow);
  face(ctx, colors.cocoa, [
    { x: at.x - 1.6, y: at.y + 3.2 },
    { x: at.x + 1.6, y: at.y + 3.2 },
    { x: at.x + 1, y: at.y + 3.9 },
    { x: at.x - 1, y: at.y + 3.9 },
  ]);
}
