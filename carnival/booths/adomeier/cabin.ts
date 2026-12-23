/**
 * The timber cabin at the back of the lake: log walls lit on the left and
 * shaded on the right, warm windows, a door with its lamp, a dark green
 * roof under snow, a stone chimney whose smoke curls up slowly, and string
 * lights along the eaves that twinkle gently.
 */
import { box, glow, iso, type Point, stringLights } from '../../../src/northpole/diorama';
import { theme } from '../../../src/northpole/theme';
import { blob, type Ctx, face, line } from './brushes';

const { colors } = theme;

/** The cabin's walls on the ground: from (gx, gy), `w` along gx, `d` along gy, `h` high. */
const WALLS = { gx: -21, gy: -21, w: 16, d: 14, h: 12 };
/** How high the roof's ridge stands, and how far its eaves reach past the walls. */
const RIDGE = 20;
const EAVE = 1.2;
/** Where on the ridge's line (along gy) the ridge runs. */
const RIDGE_GY = WALLS.gy + WALLS.d / 2;

/** The top of the chimney, where its smoke starts. */
const CHIMNEY: Point = iso(-16, -17, 23);

/** The cabin's log walls: the lit front face, the shaded side, and the seams between logs. */
function walls(ctx: Ctx) {
  const { gx, gy, w, d, h } = WALLS;
  box(ctx, gx, gy, w, d, h, colors.wood, colors.gingerbread, colors.wood);
  for (let z = 1.5; z < h; z += 1.5) {
    line(ctx, iso(gx, gy + d, z), iso(gx + w, gy + d, z), colors.cocoa, 0.25, 0.55);
    line(ctx, iso(gx + w, gy + d, z), iso(gx + w, gy, z), colors.cocoa, 0.25, 0.7);
  }
  // Log ends at the front corner, lit on the left.
  for (let z = 0.75; z < h; z += 1.5) {
    const end = iso(gx + w, gy + d, z);
    blob(ctx, end.x, end.y, 0.7, 0.7, colors.cream, 0.8);
  }
}

/** A glowing window on the front face from gx `from`, `w` wide, with its cross bars and a snowy sill. */
function lampWindow(ctx: Ctx, from: number, w: number, time: number) {
  const front = WALLS.gy + WALLS.d;
  const flicker = 0.9 + 0.1 * Math.sin(time / 700 + from);
  const corners = [
    iso(from, front, 4),
    iso(from + w, front, 4),
    iso(from + w, front, 9),
    iso(from, front, 9),
  ];
  face(ctx, colors.cocoa, corners);
  face(
    ctx,
    colors.lantern,
    [
      iso(from + 0.4, front, 4.4),
      iso(from + w - 0.4, front, 4.4),
      iso(from + w - 0.4, front, 8.6),
      iso(from + 0.4, front, 8.6),
    ],
    flicker,
  );
  line(ctx, iso(from + w / 2, front, 4.4), iso(from + w / 2, front, 8.6), colors.cocoa, 0.35);
  line(ctx, iso(from + 0.4, front, 6.5), iso(from + w - 0.4, front, 6.5), colors.cocoa, 0.35);
  line(ctx, iso(from - 0.3, front, 3.8), iso(from + w + 0.3, front, 3.8), colors.snow, 0.7);
  const middle = iso(from + w / 2, front, 6.5);
  glow(ctx, middle.x, middle.y, 7, flicker);
}

/** The door on the cabin's shaded side, with a wreath and the warm lamp beside it. */
function door(ctx: Ctx, time: number) {
  const side = WALLS.gx + WALLS.w;
  face(ctx, colors.cocoa, [
    iso(side, -12.5, 0),
    iso(side, -9.5, 0),
    iso(side, -9.5, 7.5),
    iso(side, -12.5, 7.5),
  ]);
  const wreath = iso(side, -11, 5.8);
  ctx.strokeStyle = colors.pine;
  ctx.lineWidth = 0.6;
  ctx.beginPath();
  ctx.ellipse(wreath.x, wreath.y, 0.9, 1.1, 0, 0, Math.PI * 2);
  ctx.stroke();
  blob(ctx, wreath.x, wreath.y + 1, 0.35, 0.35, colors.berry);
  const lamp = iso(side, -8.5, 8.5);
  blob(ctx, lamp.x, lamp.y, 0.6, 0.8, colors.glow);
  glow(ctx, lamp.x, lamp.y, 5, 0.85 + 0.15 * Math.sin(time / 900));
}

/** The dark green roof: its back slope, the gable over the door's side, and the snowy front slope. */
function roof(ctx: Ctx) {
  const { gx, gy, w, d, h } = WALLS;
  const left = gx - EAVE;
  const right = gx + w + EAVE;
  const back = [
    iso(left, RIDGE_GY, RIDGE),
    iso(right, RIDGE_GY, RIDGE),
    iso(right, gy - EAVE, h - 0.6),
    iso(left, gy - EAVE, h - 0.6),
  ];
  face(ctx, colors.pineDark, back);
  face(ctx, colors.wood, [
    iso(gx + w, gy + d, h),
    iso(gx + w, gy, h),
    iso(gx + w, RIDGE_GY, RIDGE - 0.6),
  ]);
  const front = [
    iso(left, gy + d + EAVE, h - 0.6),
    iso(right, gy + d + EAVE, h - 0.6),
    iso(right, RIDGE_GY, RIDGE),
    iso(left, RIDGE_GY, RIDGE),
  ];
  face(ctx, colors.pine, front);
  // Snow lies thick along the ridge and in drifts down the slope.
  face(ctx, colors.snowLit, [
    iso(left, RIDGE_GY + 2.2, RIDGE - 1.6),
    iso(right, RIDGE_GY + 2.2, RIDGE - 1.6),
    iso(right, RIDGE_GY, RIDGE + 0.3),
    iso(left, RIDGE_GY, RIDGE + 0.3),
  ]);
  for (const [at, reach] of [
    [-19, 3],
    [-12, 4],
    [-8, 2.5],
  ] as const) {
    face(
      ctx,
      colors.snow,
      [
        iso(at, RIDGE_GY + 2, RIDGE - 1.5),
        iso(at + reach, RIDGE_GY + 2, RIDGE - 1.5),
        iso(at + reach / 2, RIDGE_GY + 4.5, RIDGE - 4.6),
      ],
      0.9,
    );
  }
  face(ctx, colors.snowShade, [
    iso(left, gy + d + EAVE, h - 0.6),
    iso(right, gy + d + EAVE, h - 0.6),
    iso(right, gy + d + EAVE, h - 1.4),
    iso(left, gy + d + EAVE, h - 1.4),
  ]);
}

/** The stone chimney behind the ridge, with snow on its top. */
function chimney(ctx: Ctx) {
  box(ctx, -17, -18, 2, 2, 7, colors.snow, colors.mountainFar, colors.mountain, 16);
  for (let z = 18; z < 23; z += 1.6)
    line(ctx, iso(-17, -16, z), iso(-15, -16, z), colors.mountain, 0.2);
}

/** Puffs of smoke rising from the chimney, drifting right and fading as they go. */
export function smoke(ctx: Ctx, time: number) {
  for (let k = 0; k < 6; k++) {
    const age = (((time / 4200 + k / 6) % 1) + 1) % 1;
    const x = CHIMNEY.x + age * 7 + Math.sin(time / 1300 + k * 2) * 1.2;
    const y = CHIMNEY.y - 1 - age * 14;
    blob(ctx, x, y, 1.2 + age * 2.6, 1 + age * 2, colors.cloud, 0.55 * (1 - age));
  }
}

/** The string of Christmas lights along the front eave, sagging between its hooks. */
function eaveLights(ctx: Ctx, time: number) {
  const { gx, gy, w, d, h } = WALLS;
  const lights: Point[] = [];
  for (let n = 0; n <= 14; n++) {
    const along = gx - EAVE + ((w + 2 * EAVE) * n) / 14;
    const sag = Math.sin(((n % 3) / 3) * Math.PI) * 0.8;
    const p = iso(along, gy + d + EAVE, h - 1.6);
    lights.push({ x: p.x, y: p.y + sag });
  }
  stringLights(ctx, lights, [colors.berry, colors.gold, colors.mint, colors.violet], time);
}

/** The whole cabin, back to front. */
export function cabin(ctx: Ctx, time: number) {
  const foot = iso(-13, -14);
  blob(ctx, foot.x + 4, foot.y + 6, 20, 6, colors.shadow, 0.22);
  chimney(ctx);
  walls(ctx);
  lampWindow(ctx, -19.5, 3.5, time);
  lampWindow(ctx, -12.5, 3.5, time + 2000);
  door(ctx, time);
  roof(ctx);
  eaveLights(ctx, time);
}
