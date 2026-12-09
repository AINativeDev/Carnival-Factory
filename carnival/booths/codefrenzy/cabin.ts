/**
 * The log cabin the cats brew in, the booth's backdrop: walls of stacked logs
 * lit from the upper left, a snowy roof, a glowing window, a wreath, Christmas
 * lights along every edge and the station's name on a board over the ridge.
 */
import { glow, iso, type Point, stringLights } from '../../../src/northpole/diorama';
import { theme } from '../../../src/northpole/theme';
import { type Ctx, disc, face } from './brushes';
import { BULBS, nameBoard, swag } from './sign';

const { colors } = theme;

/** The cabin's footprint on the slab and its heights: walls, then the ridge above them. */
const CABIN = { x0: -22, x1: -2, y0: -14, y1: -2, walls: 28, ridge: 37 };
/** How far the ridge runs along the cabin's middle. */
const MID = (CABIN.y0 + CABIN.y1) / 2;
/** A wall of logs between ground points `a` and `b`, `h` high, in two alternating browns, shaded by `shade`. */
function logWall(ctx: Ctx, a: [number, number], b: [number, number], h: number, shade: number) {
  const at = (p: [number, number], z: number) => iso(p[0], p[1], z);
  const logs = 8;
  for (let k = 0; k < logs; k++) {
    const z0 = (h * k) / logs;
    const z1 = (h * (k + 1)) / logs;
    face(ctx, k % 2 ? colors.wood : colors.gingerbread, [
      at(a, z0),
      at(b, z0),
      at(b, z1),
      at(a, z1),
    ]);
    face(ctx, colors.cocoa, [at(a, z0), at(b, z0), at(b, z0 + 0.5), at(a, z0 + 0.5)], 0.6);
  }
  face(ctx, colors.shadow, [at(a, 0), at(b, 0), at(b, h), at(a, h)], shade);
}

/** The warm window on the cabin's lit front, with its frame and a glow round it. */
function frontWindow(ctx: Ctx, time: number) {
  const { y1 } = CABIN;
  const pane = [iso(-17, y1, 17), iso(-10, y1, 17), iso(-10, y1, 24), iso(-17, y1, 24)];
  face(ctx, colors.cocoa, [
    iso(-17.6, y1, 16.4),
    iso(-9.4, y1, 16.4),
    iso(-9.4, y1, 24.6),
    iso(-17.6, y1, 24.6),
  ]);
  face(ctx, colors.lantern, pane, 0.9 + 0.1 * Math.sin(time / 700));
  face(ctx, colors.cocoa, [
    iso(-13.8, y1, 17),
    iso(-13.2, y1, 17),
    iso(-13.2, y1, 24),
    iso(-13.8, y1, 24),
  ]);
  face(ctx, colors.cocoa, [
    iso(-17, y1, 20.2),
    iso(-10, y1, 20.2),
    iso(-10, y1, 20.8),
    iso(-17, y1, 20.8),
  ]);
  const middle = iso(-13.5, y1, 20.5);
  glow(ctx, middle.x, middle.y, 9, 0.8);
}

/** A green wreath with a berry bow, hung on the gable end. */
function wreath(ctx: Ctx, time: number) {
  const c = iso(CABIN.x1, MID, CABIN.walls + 2);
  for (let k = 0; k < 12; k++) {
    const a = (k * Math.PI) / 6 + Math.sin(time / 1_800) * 0.04;
    disc(
      ctx,
      c.x + Math.cos(a) * 2.6,
      c.y + Math.sin(a) * 2.6,
      1.2,
      k % 2 ? colors.pine : colors.pineDark,
    );
  }
  for (let k = 0; k < 4; k++)
    disc(ctx, c.x + Math.cos(k * 1.7) * 2.6, c.y + Math.sin(k * 1.7) * 2.6, 0.5, colors.berry);
  face(ctx, colors.berry, [
    { x: c.x - 1.4, y: c.y + 1.6 },
    { x: c.x, y: c.y + 2.6 },
    { x: c.x - 1.4, y: c.y + 3.6 },
  ]);
  face(ctx, colors.berry, [
    { x: c.x + 1.4, y: c.y + 1.6 },
    { x: c.x, y: c.y + 2.6 },
    { x: c.x + 1.4, y: c.y + 3.6 },
  ]);
}

/** The snowy roof: its lit front slope, the snow along its eave and the ridge's cap. */
function roof(ctx: Ctx) {
  const { x0, x1, y0, y1, walls, ridge } = CABIN;
  const eave = (x: number) => iso(x, y1 + 2, walls - 1.4);
  face(ctx, colors.cocoa, [
    iso(x1 + 1.2, y0 - 1, walls - 0.8),
    iso(x1 + 1.2, MID, ridge + 0.6),
    iso(x1 + 1.2, y1 + 2, walls - 1.4),
  ]);
  face(ctx, colors.snowShade, [
    iso(x1 + 1.2, y0 - 1, walls - 0.2),
    iso(x1 + 1.2, MID, ridge + 1.2),
    iso(x1 + 1.2, MID, ridge),
    iso(x1 + 1.2, y0 - 1, walls - 1),
  ]);
  const slope = (x: number, s: number) =>
    iso(x, y1 + 2 + (MID - y1 - 2) * s, walls - 1.4 + (ridge + 2.6 - walls) * s);
  face(ctx, colors.cocoa, [eave(x0 - 1.2), eave(x1 + 1.2), slope(x1 + 1.2, 1), slope(x0 - 1.2, 1)]);
  for (let k = 1; k < 4; k++)
    face(ctx, colors.wood, [
      slope(x0 - 1.2, k * 0.12),
      slope(x1 + 1.2, k * 0.12),
      slope(x1 + 1.2, k * 0.12 + 0.07),
      slope(x0 - 1.2, k * 0.12 + 0.07),
    ]);
  const drift: Point[] = [slope(x0 - 1.2, 1), slope(x1 + 1.2, 1)];
  for (let k = 0; k <= 10; k++)
    drift.push(slope(x1 + 1.2 - (k * (x1 - x0 + 2.4)) / 10, 0.5 + (k % 2) * 0.08));
  face(ctx, colors.snowLit, drift);
  face(ctx, colors.slab, [
    eave(x0 - 1.2),
    eave(x1 + 1.2),
    iso(x1 + 1.2, y1 + 2, walls - 2.4),
    iso(x0 - 1.2, y1 + 2, walls - 2.4),
  ]);
  // A few icicles under the eave.
  for (let x = x0; x < x1; x += 2.5) {
    const top = eave(x);
    face(
      ctx,
      colors.ice,
      [top, { x: top.x + 1, y: top.y + 0.5 }, { x: top.x + 0.4, y: top.y + 2.6 + (x % 3) }],
      0.8,
    );
  }
}

/** The whole cabin, back to front. */
export function cabin(ctx: Ctx, time: number) {
  const { x0, x1, y0, y1, walls, ridge } = CABIN;
  logWall(ctx, [x1, y1], [x1, y0], walls, 0.32);
  face(ctx, colors.wood, [iso(x1, y1, walls), iso(x1, y0, walls), iso(x1, MID, ridge)]);
  face(ctx, colors.shadow, [iso(x1, y1, walls), iso(x1, y0, walls), iso(x1, MID, ridge)], 0.4);
  wreath(ctx, time);
  logWall(ctx, [x0, y1], [x1, y1], walls, 0);
  for (let k = 0; k < 8; k++) {
    const end = iso(x1, y1, (walls * (k + 0.5)) / 8);
    disc(ctx, end.x, end.y, 1.25, colors.gingerbread);
    disc(ctx, end.x - 0.2, end.y - 0.1, 0.6, colors.cream, 0.7);
  }
  frontWindow(ctx, time);
  roof(ctx);
  nameBoard(ctx, time + 400);
  stringLights(
    ctx,
    swag(iso(x0 - 1, y1 + 2, walls - 2.2), iso(x1 + 1, y1 + 2, walls - 2.2), 12, 1.2),
    BULBS,
    time,
  );
  stringLights(
    ctx,
    swag(iso(x1 + 1.4, y1 + 2, walls - 1.2), iso(x1 + 1.4, MID, ridge + 1.6), 6, 0.6),
    BULBS,
    time + 900,
  );
  stringLights(
    ctx,
    swag(iso(x1 + 1.4, MID, ridge + 1.6), iso(x1 + 1.4, y0 - 1, walls), 6, 0.6),
    BULBS,
    time + 1_700,
  );
}
