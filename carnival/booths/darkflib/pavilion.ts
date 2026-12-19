/**
 * The covered firepit's shelter, in log-cabin style: four log posts and a low
 * wall of stacked logs at the back, open on every side, under a round roof of
 * planks with a snowy rim, a smoke vent in its middle and a little cap raised
 * over the vent. Beside it the woodpile of cordwood, log ends to the fire.
 */
import { box, cone, drum, iso, type Point, shadow } from '../../../src/northpole/diorama';
import { theme } from '../../../src/northpole/theme';
import { blob, type Ctx, face, line } from './brushes';
import { FIRE, ROOF, WOODPILE } from './layout';

const { colors } = theme;

/** Where on the ring of posts, round the fire on the snow, angle `a` is: 0 the right, PI/2 the front. */
function aroundFire(a: number, reach: number = ROOF.posts): Point {
  return { x: FIRE.x + Math.cos(a) * reach, y: FIRE.y + (Math.sin(a) * reach) / 2 };
}

/** The angles the four posts stand at, two behind the fire and two in front, so none hides it. */
const POSTS = [Math.PI * 1.15, Math.PI * 1.85, Math.PI * 0.85, Math.PI * 0.15] as const;

/** One log post from the snow up to the eaves, lit on its left, with a notch every few units. */
function post(ctx: Ctx, foot: Point) {
  const top = { x: foot.x, y: foot.y - ROOF.z };
  shadow(ctx, foot.x + 1, foot.y, 4);
  line(ctx, foot, top, colors.cocoa, 2.6);
  line(ctx, { x: foot.x - 0.6, y: foot.y }, { x: top.x - 0.6, y: top.y }, colors.wood, 1.2);
  for (let y = foot.y - 4; y > top.y; y -= 6)
    line(ctx, { x: foot.x - 1.2, y }, { x: foot.x + 1.2, y: y + 0.6 }, colors.ink, 0.3, 0.5);
}

/** The posts behind the fire, drawn before the guests. */
export function backPosts(ctx: Ctx) {
  for (const a of POSTS.slice(0, 2)) post(ctx, aroundFire(a));
}

/** The posts in front of the fire, drawn after the guests. */
export function frontPosts(ctx: Ctx) {
  for (const a of POSTS.slice(2)) post(ctx, aroundFire(a));
}

/** The low back wall: three logs stacked along the back of the ring, between the back posts. */
export function backWall(ctx: Ctx) {
  const from = POSTS[0];
  const to = POSTS[1];
  for (let k = 0; k < 3; k++) {
    const lift = 1.6 + k * 2.1;
    const along = Array.from({ length: 9 }, (_, n) => aroundFire(from + ((to - from) * n) / 8));
    ctx.strokeStyle = k % 2 ? colors.cocoa : colors.wood;
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    along.forEach((p, n) => {
      if (n) ctx.lineTo(p.x, p.y - lift);
      else ctx.moveTo(p.x, p.y - lift);
    });
    ctx.stroke();
    for (const end of [along[0], along.at(-1)])
      if (end) blob(ctx, end.x, end.y - lift, 1, 1, colors.gingerbread);
  }
}

/** The roof of planks with its snowy rim, the vent in the middle and the cap over it on four stilts. */
export function roof(ctx: Ctx) {
  const { x, y, rx, h } = ROOF;
  // The back of the eaves, which the cone's front half leaves bare.
  blob(ctx, x, y, rx, rx / 2, colors.cocoa);
  cone(ctx, x, y, rx, h, [colors.wood, colors.cocoa], 9, 0.2);
  // Snow lies along the rim in soft scallops, lit on the left.
  for (let k = 0; k <= 16; k++) {
    const a = (k / 16) * Math.PI;
    const p = { x: x + Math.cos(a) * rx * 0.97, y: y + Math.sin(a) * rx * 0.485 };
    blob(ctx, p.x, p.y - 0.6, 2.6, 1.3, k < 8 ? colors.snowLit : colors.snowShade);
  }
  // The vent: a collar of planks round the hole the smoke goes out of.
  const vent = { x, y: y - h + 4.5 };
  drum(ctx, vent.x, vent.y, 5, 2.5, [colors.cocoa, colors.wood], 4, 0, colors.ink);
  blob(ctx, vent.x, vent.y - 2.5, 3.6, 1.5, colors.berry, 0.35);
  for (const dx of [-3.8, 3.8])
    line(ctx, { x: x + dx, y: vent.y - 2.2 }, { x: x + dx, y: vent.y - 6 }, colors.ink, 0.6);
  cone(ctx, x, vent.y - 6, 7.5, 4.5, [colors.snow, colors.snowShade], 4, 0);
}

/** Where the smoke leaves the roof, between the vent's collar and its cap. */
export const VENT = { x: ROOF.x, y: ROOF.y - ROOF.h - 2 };

/** The woodpile of cordwood: a stack of split logs, their round ends towards the fire, with snow on top. */
export function woodpile(ctx: Ctx, taken: number) {
  const { gx, gy, w, d, h } = WOODPILE;
  shadow(ctx, iso(gx + w, gy + d / 2).x, iso(gx + w, gy + d / 2).y, 12);
  box(ctx, gx, gy, w, d, h, colors.snowLit, colors.wood, colors.cocoa);
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 6; col++) {
      // The top log of the middle is missing while one is in the air.
      if (taken > 0 && row === 3 && col === 2) continue;
      const end = iso(gx + w, gy + 0.9 + col * 1.5 + (row % 2) * 0.6, 0.9 + row * 1.6);
      blob(ctx, end.x, end.y, 0.85, 0.8, colors.gingerbread);
      blob(ctx, end.x + 0.1, end.y, 0.4, 0.36, colors.cocoa, 0.6);
    }
  }
  face(
    ctx,
    colors.snow,
    [iso(gx, gy, h + 0.8), iso(gx + w, gy, h), iso(gx + w, gy + d, h), iso(gx, gy + d, h + 0.8)],
    0.9,
  );
}
