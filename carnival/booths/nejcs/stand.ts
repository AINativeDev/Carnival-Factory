/**
 * The candy apple stand itself, the booth's hero: a wooden counter with its
 * corner posts, the bubbling pot of cinnamon glaze every apple is dipped in,
 * and a rack of finished candy apples on sticks. awning.ts draws the striped
 * canvas roof that stands over them.
 */
import { box, drum, glow, iso, shadow } from '../../../src/northpole/diorama';
import { theme } from '../../../src/northpole/theme';
import { type Ctx, disc, face } from './brushes';
import { apple } from './candy';
import { POT } from './flight';
import type { AppleColour } from './orchard';

const { colors } = theme;

/** The counter on the slab: from (gx, gy), `w` along gx, `d` along gy and `h` high. */
export const COUNTER = { gx: -2, gy: 2, w: 18, d: 10, h: 9 } as const;
/** How high the posts hold the roof's back and front edges. */
export const ROOF = { back: 29, front: 25 } as const;

/** The candy apples standing ready on the rack: where on the counter, and their colour. */
const RACK: readonly { gx: number; gy: number; colour: AppleColour }[] = [
  { gx: 9, gy: 4.5, colour: 'red' },
  { gx: 12.5, gy: 4.5, colour: 'yellow' },
  { gx: 8, gy: 8.5, colour: 'yellow' },
  { gx: 11.5, gy: 8.5, colour: 'red' },
];

/** Where a candy apple nobody ordered is set down on the rack: on the counter at (14.5, 7), standing on its stick. */
export const RACK_SPOT = { x: 57.5, y: 65.4 };

/** A post at (gx, gy) up to `h`, wrapped in a berry ribbon like the canvas above. */
function post(ctx: Ctx, gx: number, gy: number, h: number) {
  box(ctx, gx - 0.5, gy - 0.5, 1, 1, h, colors.wood, colors.wood, colors.cocoa);
  for (let z = 2; z < h - 1; z += 4) {
    const a = iso(gx - 0.5, gy + 0.5, z);
    const b = iso(gx + 0.5, gy + 0.5, z + 1.2);
    face(ctx, colors.berry, [a, { x: b.x, y: b.y + 1.2 }, b, { x: a.x, y: a.y - 1.2 }], 0.8);
  }
}

/** The counter's planked body, its lit top, and a warm lamp glow on the snow before it. */
function counter(ctx: Ctx) {
  const { gx, gy, w, d, h } = COUNTER;
  shadow(ctx, iso(gx + w / 2, gy + d / 2).x + 4, iso(gx + w, gy + d).y - 2, 34);
  const front = iso(gx + w / 2, gy + d + 2);
  glow(ctx, front.x, front.y, 14, 0.6);
  box(ctx, gx, gy, w, d, h, colors.gingerbread, colors.wood, colors.cocoa);
  // Planks on the front.
  for (let s = 3; s < w; s += 3) {
    face(
      ctx,
      colors.cocoa,
      [
        iso(gx + s, gy + d),
        iso(gx + s + 0.25, gy + d),
        iso(gx + s + 0.25, gy + d, h - 1),
        iso(gx + s, gy + d, h - 1),
      ],
      0.5,
    );
  }
  // A cream band under the counter top, with berry dots like sugar sprinkles.
  face(ctx, colors.cream, [
    iso(gx, gy + d, h - 1),
    iso(gx + w, gy + d, h - 1),
    iso(gx + w, gy + d, h - 2.6),
    iso(gx, gy + d, h - 2.6),
  ]);
  for (let s = 1; s < w; s += 2) {
    const dot = iso(gx + s, gy + d, h - 1.8);
    disc(ctx, dot.x, dot.y, 0.35, s % 4 === 1 ? colors.berry : colors.gold);
  }
}

/** The pot of cinnamon glaze on the counter, bubbling slowly, with the mouth every apple drops into. */
function pot(ctx: Ctx, time: number) {
  glow(ctx, POT.x, POT.y, 9, 0.7);
  drum(ctx, POT.x, POT.y + 4.5, 4.4, 4.5, [colors.cocoa, colors.ink], 6, 0, colors.gingerbread);
  for (let n = 0; n < 3; n++) {
    const t = (time / 1100 + n / 3) % 1;
    const x = POT.x - 2 + n * 2;
    disc(ctx, x, POT.y - 0.2, 0.5 + 0.5 * Math.sin(t * Math.PI), colors.lantern, 0.8 * (1 - t));
  }
  // A wooden spoon resting in it, stirring a little.
  const tip = { x: POT.x + 2 + Math.sin(time / 800), y: POT.y - 0.5 };
  ctx.strokeStyle = colors.wood;
  ctx.lineWidth = 0.8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.lineTo(tip.x + 4, tip.y - 6);
  ctx.stroke();
}

/** The back posts, the counter, the pot and the rack, drawn before whatever stands in front. */
export function stand(ctx: Ctx, time: number) {
  const { gx, gy, w, d } = COUNTER;
  post(ctx, gx, gy, ROOF.back);
  post(ctx, gx + w, gy, ROOF.back);
  counter(ctx);
  pot(ctx, time);
  for (const [n, spot] of RACK.entries()) {
    const p = iso(spot.gx, spot.gy, COUNTER.h);
    shadow(ctx, p.x + 0.4, p.y, 3);
    apple(ctx, p.x, p.y - 2.4 - 0.25 * Math.sin(time / 700 + n), 2, spot.colour, time, 1, true);
  }
  post(ctx, gx, gy + d, ROOF.front);
  post(ctx, gx + w, gy + d, ROOF.front);
}
