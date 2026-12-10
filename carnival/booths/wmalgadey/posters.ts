/**
 * The retro game posters on the walls, all games of the arcade's own: Star
 * Sled, a sleigh racing past the stars; Penguin Dash, a penguin on the run;
 * and Snow Blaster, a little ship holding off falling snowflakes. Each has
 * pixel art that moves a little, slowly, and a lamp's warm light on it.
 */
import { glow } from '../../../src/northpole/diorama';
import { signFont, theme } from '../../../src/northpole/theme';
import { blob, type Ctx, lettering, rect, sprite } from './brushes';
import { INKS } from './sprites';

const { colors } = theme;

/** The penguin on its poster, in two steps of its waddle. */
const PENGUIN_STEPS: readonly (readonly string[])[] = [
  ['..kkkk..', '.kkkkkk.', '.kwkkwk.', '.kwwwwk.', 'kkwggwkk', 'kkwwwwkk', '.kwwwwk.', '..g..g..'],
  ['..kkkk..', '.kkkkkk.', '.kwkkwk.', '.kwwwwk.', 'kkwggwkk', 'kkwwwwkk', '.kwwwwk.', '.g....g.'],
];
/** Snow Blaster's ship and the snowflakes it holds off. */
const SHIP = ['...g...', '..ggg..', '..gwg..', '.bgggb.', 'bbgggbb', 'b..k..b'];
const FLAKE = ['w.w.w', '.www.', 'wwwww', '.www.', 'w.w.w'];
/** The sled racing across Star Sled's poster. */
const SLED = ['....bb..', '...bsb..', 'ggggggg.', '.g....g.', 'cccccccc'];

/** A poster's paper with its shadow on the wall and its title in `ink` along the top. */
function paper(ctx: Ctx, x: number, y: number, w: number, h: number, title: string, ink: string) {
  rect(ctx, x + 0.6, y + 0.7, w, h, colors.shadow, 0.6);
  rect(ctx, x - 0.5, y - 0.5, w + 1, h + 1, colors.cream);
  rect(ctx, x, y, w, h, colors.ink);
  lettering(ctx, title, { x: x + w / 2, y: y + 2.2 }, 0.1, signFont('slab', 24), ink, w - 1);
}

/** Star Sled, on the wall low on the left. */
export function starSled(ctx: Ctx, time: number) {
  const [x, y, w, h] = [4, 38, 15, 15];
  paper(ctx, x, y, w, h, 'STAR SLED', colors.gold);
  for (let k = 0; k < 7; k++) {
    const twinkle = 0.5 + 0.4 * Math.sin(time / 1_100 + k * 2.1);
    blob(ctx, x + 1.5 + ((k * 5.3) % 12), y + 5 + ((k * 3.7) % 8), 0.3, 0.3, colors.glow, twinkle);
  }
  rect(ctx, x, y + h - 2.5, w, 2.5, colors.mountain);
  const ride = Math.sin(time / 700) * 0.8;
  sprite(ctx, SLED, x + 3.5, y + 8 + ride, 0.9, INKS);
  glow(ctx, x + w / 2, y - 1, 9, 0.6);
}

/** Penguin Dash, high on the right, its penguin waddling on the spot. */
export function penguinDash(ctx: Ctx, time: number) {
  const [x, y, w, h] = [77, 14, 18, 17];
  paper(ctx, x, y, w, h, 'PENGUIN DASH', colors.mint);
  rect(ctx, x, y + h - 4, w, 4, colors.ice, 0.8);
  const step = PENGUIN_STEPS[Math.floor(time / 450) % 2] ?? [];
  sprite(ctx, step, x + 5.2, y + 5, 1, INKS);
  for (let k = 0; k < 3; k++) {
    const dash = (time / 1_400 + k / 3) % 1;
    rect(ctx, x + 1 + dash * 4, y + 8 + k * 2, 2, 0.4, colors.snow, 1 - dash);
  }
  glow(ctx, x + w / 2, y - 1, 10, 0.6);
}

/** Snow Blaster, between the window and the cabinet. */
export function snowBlaster(ctx: Ctx, time: number) {
  const [x, y, w, h] = [23, 15, 9, 17];
  paper(ctx, x, y, w, h, 'SNOW BLAST', colors.berry);
  for (let k = 0; k < 3; k++) {
    const drift = Math.sin(time / 1_500 + k) * 0.8;
    sprite(ctx, FLAKE, x + 0.8 + k * 2.8 + drift * 0.3, y + 5 + (k % 2) * 2.5, 0.42, INKS);
  }
  const glide = Math.sin(time / 1_000) * 1.6;
  sprite(ctx, SHIP, x + 2.9 + glide, y + h - 4.2, 0.48, INKS);
}
