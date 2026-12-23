/**
 * The two screens on the desk: the big monitor, the hero of the booth, with
 * code typing itself line by line under a Carlcod.es title bar, and the laptop
 * beside it running its build in a terminal. Their faces look out to the lower
 * left, so the code on them leans with the world's angle.
 */
import { box } from '../../../src/northpole/diorama';
import { canvasFont, theme } from '../../../src/northpole/theme';
import { type Ctx, disc, face, lettering, onFace } from './brushes';

const { colors } = theme;

/** The desk top's height above the snow, where everything on it stands. */
export const DESK_TOP = 11;
/** The monitor's screen: its left edge along the ground, the line its face stands on, its top and its size. */
export const SCREEN = { gx: -8, gy: -10, top: 37, w: 23, h: 22 };
/** How long the coder takes to type one line of code, in ms. */
const LINE_TIME = 900;

/** A line of code: how far it is indented, then each word's length and colour. */
type CodeLine = readonly [indent: number, ...words: (readonly [length: number, colour: string])[]];

/** The code on the monitor, a little function written over and over, its keywords, names and strings in colour. */
const CODE: readonly CodeLine[] = [
  [0, [4, colors.violet], [6, colors.snow], [3, colors.muted]],
  [1, [3, colors.violet], [4, colors.snow], [5, colors.mint]],
  [1, [2, colors.violet], [5, colors.snow], [2, colors.gold]],
  [2, [5, colors.berry], [7, colors.mint]],
  [1, [4, colors.snow], [2, colors.muted], [6, colors.glow]],
  [1, [6, colors.violet], [5, colors.snow]],
  [0, [1, colors.muted]],
  [0, [8, colors.muted], [6, colors.muted]],
  [0, [5, colors.violet], [4, colors.snow], [4, colors.gold]],
  [1, [3, colors.violet], [3, colors.snow], [7, colors.mint]],
];

/** How many lines show on the monitor at once. */
const SHOWN = 8;

/** One line of code at `y` on a screen, `typed` of it from 0 to 1 typed so far, in bars `height` tall. */
function codeLine(ctx: Ctx, line: CodeLine, y: number, typed: number, height: number) {
  const [indent, ...words] = line;
  const total = words.reduce((sum, [length]) => sum + length + 1, 0);
  let x = 1 + indent * 1.6;
  let left = typed * total;
  for (const [length, colour] of words) {
    const shown = Math.max(0, Math.min(length, left));
    if (shown > 0) {
      ctx.fillStyle = colour;
      ctx.fillRect(x, y, shown * 0.62, height);
    }
    x += (length + 1) * 0.62;
    left -= length + 1;
  }
  return x;
}

/** The code on the monitor, typed one line at a time and scrolling up, with the cursor after it. */
function code(ctx: Ctx, time: number, speed: number) {
  const typedLines = (time * speed) / LINE_TIME;
  const current = Math.floor(typedLines);
  for (let row = 0; row < SHOWN; row++) {
    const n = current - (SHOWN - 1) + row;
    const line = CODE.at(((n % CODE.length) + CODE.length) % CODE.length);
    if (!line || n < 0) continue;
    const typed = n === current ? typedLines - current : 1;
    const end = codeLine(ctx, line, 4 + row * 1.9, typed, 0.9);
    if (n === current) {
      ctx.globalAlpha = 0.6 + 0.4 * Math.sin(time / 260);
      ctx.fillStyle = colors.mint;
      ctx.fillRect(Math.min(end, SCREEN.w - 1.2), 3.8 + row * 1.9, 0.5, 1.3);
      ctx.globalAlpha = 1;
    }
  }
}

/** The monitor's title bar, with its three little lights and the booth's name. */
function titleBar(ctx: Ctx) {
  ctx.fillStyle = colors.night;
  ctx.fillRect(0, 0, SCREEN.w, 2.6);
  disc(ctx, 1.2, 1.3, 0.45, colors.berry);
  disc(ctx, 2.5, 1.3, 0.45, colors.gold);
  disc(ctx, 3.8, 1.3, 0.45, colors.mint);
  lettering(ctx, 'carlcod.es', 12, 1.35, 0.11, canvasFont('body', 'bold'), colors.snow);
}

/** The monitor's status line: what the build says, with a lit dot when it's good. */
function statusLine(ctx: Ctx, status: string, good: boolean) {
  ctx.fillStyle = colors.night;
  ctx.fillRect(0, SCREEN.h - 2.4, SCREEN.w, 2.4);
  disc(ctx, 1.3, SCREEN.h - 1.2, 0.5, good ? colors.mint : colors.gold);
  lettering(
    ctx,
    status,
    2.4,
    SCREEN.h - 1.1,
    0.09,
    canvasFont('body', 'bold'),
    colors.mint,
    'left',
  );
}

/**
 * The big monitor on its stand at the back of the desk, typing code at
 * `speed` (1 at rest, faster in a game) with `status` on its last line.
 */
export function monitor(ctx: Ctx, time: number, speed: number, status: string, good: boolean) {
  const { gx, gy, top, w, h } = SCREEN;
  box(ctx, gx + w / 2 - 4, gy - 2.5, 8, 4, 0.6, colors.ink, colors.night, colors.shadow, DESK_TOP);
  box(
    ctx,
    gx + w / 2 - 1,
    gy - 1.6,
    2,
    1,
    top - h - DESK_TOP,
    colors.ink,
    colors.night,
    colors.shadow,
    DESK_TOP,
  );
  box(
    ctx,
    gx - 0.8,
    gy - 1,
    w + 1.6,
    1,
    h + 1.6,
    colors.ink,
    colors.night,
    colors.shadow,
    top - h - 0.8,
  );
  onFace(ctx, gx, gy, top, () => {
    ctx.fillStyle = colors.surface;
    ctx.fillRect(0, 0, w, h);
    titleBar(ctx);
    code(ctx, time, speed);
    statusLine(ctx, status, good);
    // The screen's sheen: lit at the upper left, like everything at the North Pole.
    face(
      ctx,
      colors.snowLit,
      [
        { x: 0, y: 0 },
        { x: 7, y: 0 },
        { x: 0, y: 7 },
      ],
      0.07,
    );
  });
}

/** The cool light the screens throw on the desk top in front of them. */
export function screenLight(ctx: Ctx, time: number) {
  ctx.fillStyle = colors.ice;
  ctx.globalAlpha = 0.13 + 0.03 * Math.sin(time / 700);
  ctx.beginPath();
  ctx.ellipse(57, 50, 17, 6, 0.46, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}

/** The laptop open at the left end of the desk, its terminal scrolling a build. */
export function laptop(ctx: Ctx, time: number) {
  box(ctx, -18, -7.5, 7, 5, 0.7, colors.snowShade, colors.slab, colors.slabShade, DESK_TOP);
  box(ctx, -18, -8.1, 7, 0.6, 5.6, colors.slab, colors.slabShade, colors.shadow, DESK_TOP + 0.4);
  onFace(ctx, -17.6, -7.5, DESK_TOP + 5.6, () => {
    ctx.fillStyle = colors.night;
    ctx.fillRect(0, 0, 6.2, 4.8);
    const step = Math.floor(time / 450);
    for (let row = 0; row < 4; row++) {
      const n = step + row;
      ctx.fillStyle = n % 5 === 0 ? colors.gold : colors.aurora;
      ctx.fillRect(0.5, 0.6 + row * 1, 1.5 + ((n * 37) % 30) / 10, 0.45);
    }
  });
}
