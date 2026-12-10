/**
 * The hero of the booth: a big upright arcade cabinet in the middle of the
 * room, with its "Frost Fighters" marquee and chasing bulbs, the screen's
 * bezel, a control panel with a joystick that leans towards the pointer and
 * three buttons that light up when tapped, and a coin door glowing low down.
 */
import { type Point, shadow, stringLights } from '../../../src/northpole/diorama';
import { signFont, theme } from '../../../src/northpole/theme';
import { blob, type Ctx, face, line, neon, pts, rect } from './brushes';
import { hum } from './room';

const { colors } = theme;

/** Where the cabinet's game is drawn: the glass inside the bezel. */
export const SCREEN = { x: 37, y: 24, w: 26, h: 25 };
/** The foot of the joystick's stick, on the control panel. */
export const JOYSTICK: Point = { x: 40.5, y: 57.4 };
/** The three buttons on the control panel, and their colours. */
export const BUTTONS: readonly { at: Point; colour: string }[] = [
  { at: { x: 52, y: 57.6 }, colour: colors.berry },
  { at: { x: 56.5, y: 56.6 }, colour: colors.gold },
  { at: { x: 61, y: 57.6 }, colour: colors.mint },
];

/** The cabinet's body: its shaded side, its top, the front with its trim, the marquee and the bezel. */
export function cabinet(ctx: Ctx, time: number) {
  shadow(ctx, 54, 93, 46);
  face(ctx, colors.ink, pts(67, 13, 73, 10, 73, 89, 67, 93));
  face(ctx, colors.mountain, pts(33, 13, 39, 10, 73, 10, 67, 13));
  face(ctx, colors.surface, pts(33, 13, 67, 13, 67, 93, 33, 93));
  rect(ctx, 33, 13, 1.4, 80, colors.violet, 0.9);
  rect(ctx, 65.6, 13, 1.4, 80, colors.violet, 0.9);
  rect(ctx, 33, 13, 0.6, 80, colors.cream, 0.25);
  marquee(ctx, time);
  rect(ctx, 35, 22, 30, 29, colors.ink);
  rect(ctx, 35, 22, 30, 0.6, colors.mountain);
  coinDoor(ctx, time);
  rect(ctx, 33, 88, 34, 5, colors.ink);
}

/** The lit marquee across the top, its name in gold neon over a row of slowly chasing bulbs. */
function marquee(ctx: Ctx, time: number) {
  rect(ctx, 34.2, 13.8, 31.6, 7.4, colors.cocoa);
  rect(ctx, 34.8, 14.4, 30.4, 6.2, colors.night);
  const font = signFont('slab', 30);
  neon(ctx, 'FROST FIGHTERS', { x: 50, y: 17 }, 0.13, font, colors.gold, hum(time, 0.7), 28);
  const bulbs = Array.from({ length: 9 }, (_, n) => ({ x: 36 + n * 3.5, y: 20.2 }));
  stringLights(ctx, bulbs, [colors.berry, colors.gold, colors.mint], time);
}

/** The coin door, its two slots glowing warm. */
function coinDoor(ctx: Ctx, time: number) {
  rect(ctx, 44, 70, 12, 12, colors.ink);
  rect(ctx, 44, 70, 12, 0.5, colors.mountain);
  for (const x of [46.5, 51.5]) {
    const strength = hum(time, x);
    rect(ctx, x, 73, 2, 3.4, colors.night);
    rect(ctx, x + 0.75, 73.4, 0.5, 2.6, colors.lantern, strength);
    blob(ctx, x + 1, 74.7, 2.2, 2.6, colors.lantern, 0.12 * strength);
  }
  rect(ctx, 46, 79, 8, 1, colors.slabShade);
}

/** How far the stick leans towards `look`, in drawing units, or a gentle wiggle with nobody there. */
export function stickLean(look: Point | undefined, time: number): Point {
  if (!look) return { x: Math.sin(time / 380) * 1.4, y: 0 };
  const clamp = (v: number) => Math.max(-1, Math.min(1, v));
  return { x: clamp((look.x - JOYSTICK.x) / 25) * 2.2, y: clamp((look.y - JOYSTICK.y) / 25) * 1 };
}

/** The control panel, the joystick leaning by `lean`, and the buttons, lit by how recently each was pressed. */
export function controls(ctx: Ctx, lean: Point, lit: readonly number[]) {
  face(ctx, colors.mountain, pts(33, 52, 67, 52, 70, 60, 30, 60));
  face(ctx, colors.ink, pts(30, 60, 70, 60, 70, 63, 30, 63));
  rect(ctx, 30, 60, 40, 0.4, colors.violet, 0.8);
  blob(ctx, JOYSTICK.x, JOYSTICK.y, 2.4, 1.1, colors.ink);
  const knob = { x: JOYSTICK.x + lean.x, y: JOYSTICK.y - 4 + lean.y };
  line(ctx, JOYSTICK, knob, colors.slabShade, 0.9);
  blob(ctx, knob.x, knob.y, 1.6, 1.5, colors.berry);
  blob(ctx, knob.x - 0.5, knob.y - 0.5, 0.5, 0.4, colors.cream, 0.7);
  BUTTONS.forEach(({ at, colour }, n) => {
    const press = lit[n] ?? 0;
    blob(ctx, at.x, at.y + 0.5, 1.8, 0.9, colors.ink);
    blob(ctx, at.x, at.y + press * 0.4, 1.6, 0.8, colour);
    if (press > 0) blob(ctx, at.x, at.y, 3.4, 2, colour, 0.3 * press);
  });
}

/** The light the screen throws into the dark room, in the colour the game is showing. */
export function screenLight(ctx: Ctx, tint: string, strength: number) {
  blob(ctx, 50, 36, 30, 22, tint, 0.06 * strength);
  blob(ctx, 50, 97, 30, 4, tint, 0.1 * strength);
}
