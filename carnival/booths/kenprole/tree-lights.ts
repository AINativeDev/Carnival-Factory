/**
 * The giant tree's thousands of lights, as a few hundred bulbs a booth can
 * draw each frame: rainbow and warm white, hung in rows down the tree, each
 * twinkling slowly at its own pace. A show brightens them all together, and
 * the bulbs near the pointer glow a little more.
 */
import { theme } from '../../../src/northpole/theme';
import type { Point } from '../../../src/northpole/diorama';

const { colors } = theme;

/** Where the tree stands, in 0 to 100 units: its tip, its foot and its half width at the foot. */
export const TREE = { x: 50, tip: 12, foot: 52, reach: 17 };

/** The bulbs' colours: the rainbow, and warm white twice as often. */
const COLOURS = [
  colors.berry,
  colors.glow,
  colors.gold,
  colors.snowLit,
  colors.mint,
  colors.lantern,
  colors.ice,
  colors.glow,
  colors.violet,
  colors.snowLit,
];

/** One bulb on the tree: where, its colour, and its own number for its twinkle. */
export interface Bulb extends Point {
  colour: string;
  n: number;
}

/** A steady scatter from 0 to 1 for bulb `n`, so the lights look hung by hand. */
const scatter = (n: number) => {
  const s = Math.sin(n * 12.9898) * 43758.5453;
  return s - Math.floor(s);
};

/** How wide the tree is either side of its middle, `y` down from the top of the screen. */
export function treeHalfWidth(y: number) {
  return (TREE.reach * (y - TREE.tip)) / (TREE.foot - TREE.tip);
}

/** Every bulb on the tree, top to bottom, the same every frame. */
export function bulbs(): Bulb[] {
  const lights: Bulb[] = [];
  for (let y = TREE.tip + 3; y < TREE.foot - 1; y += 1.5) {
    const half = treeHalfWidth(y) * 0.86;
    const across = Math.max(1, Math.round(half / 1.15));
    for (let k = 0; k < across; k++) {
      const n = lights.length;
      const x = TREE.x - half + ((k + 0.5 + (scatter(n) - 0.5) * 0.6) / across) * half * 2;
      lights.push({
        x,
        y: y + (scatter(n + 99) - 0.5) * 1.1,
        colour: COLOURS[n % COLOURS.length] ?? colors.glow,
        n,
      });
    }
  }
  return lights;
}

/** How bright bulb `n` is at `time`, from 0.35 to 1: a slow twinkle, never a blink. */
export function twinkle(n: number, time: number) {
  return 0.675 + 0.325 * Math.sin(time / (700 + ((n * 37) % 500)) + n * 2.3);
}

const LIGHTS = bulbs();

/** The tree's bulbs at `time`, brighter by `flare` from a show and near the pointer at `near`. */
export function drawBulbs(
  ctx: CanvasRenderingContext2D,
  time: number,
  flare: number,
  near: Point | undefined,
) {
  for (const bulb of LIGHTS) {
    const close = near ? Math.max(0, 1 - Math.hypot(bulb.x - near.x, bulb.y - near.y) / 9) : 0;
    const level = Math.min(1, twinkle(bulb.n, time) + flare * 0.5 + close * 0.4);
    ctx.fillStyle = bulb.colour;
    ctx.globalAlpha = 0.16 * level + 0.12 * flare;
    ctx.beginPath();
    ctx.arc(bulb.x, bulb.y, 1.1 + flare * 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = level;
    ctx.beginPath();
    ctx.arc(bulb.x, bulb.y, 0.42, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}
