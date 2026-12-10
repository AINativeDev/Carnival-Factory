import type { NorthPoleSquare } from '../../../src/northpole/square';
import { theme } from '../../../src/northpole/theme';
import { penguin, secondCabinet } from './arcade-corner';
import { BUTTONS, cabinet, controls, screenLight, stickLean } from './cabinet';
import { advance, type Game, newGame, stageOf, type Tap, TAP_FADE } from './game';
import { footer, pointerGlow, tapBursts } from './hud';
import { poseAt } from './moves';
import { headTurn, player } from './player';
import { penguinDash, snowBlaster, starSled } from './posters';
import { floor, neonSign, northWindow, wall } from './room';
import { screen } from './screen';

let game: Game | undefined;

/** Which of the three buttons a tap at `x`, in the drawing's 100 units, presses: the one on its side. */
export function buttonFor(x: number): number {
  if (x < 42) return 0;
  return x < 58 ? 1 : 2;
}

/** How lit each button is at `time`, from 0 to 1, by the taps that pressed it. */
export function buttonsLit(taps: readonly Tap[], time: number): number[] {
  const lit = BUTTONS.map(() => 0);
  for (const tap of taps) {
    const n = buttonFor(tap.x);
    lit[n] = Math.max(lit[n] ?? 0, 1 - (time - tap.at) / TAP_FADE);
  }
  return lit;
}

/**
 * Neon Arcade: a dark arcade at the North Pole humming with neon, retro game
 * posters on its walls, and an elf at a big cabinet playing Frost Smash, a
 * pixel game in the spirit of the classics. On the screen a headband hero
 * faces a big bearded wrestler, his cheering coach, and every five seconds
 * leaps into a rising uppercut that cracks an ice block in a burst of sparks. Inside, Combo Rush: tap on the beat to chain
 * uppercuts into a combo.
 */
const booth: NorthPoleSquare = {
  id: 'wmalgadey',
  name: 'Neon Arcade',
  description:
    'A neon-lit arcade where an elf plays Frost Smash: tap on the beat to chain rising uppercuts into a combo.',
  stall: { shape: 'kiosk', roof: 'violet', trim: 'mint' },
  draw(ctx, size, time, pointer) {
    game = advance(game ?? newGame(time), time, pointer, size);
    const { look, taps } = game;
    const stage = stageOf(game, time);
    const pose = poseAt(stage.since);
    const lit = buttonsLit(taps, time);
    const latest = taps.at(-1);
    const pressed = BUTTONS.at(latest ? buttonFor(latest.x) : 1);
    const lean = stickLean(look, time);
    ctx.save();
    ctx.scale(size / 100, size / 100);
    wall(ctx, time);
    floor(ctx);
    northWindow(ctx, time);
    neonSign(ctx, time);
    snowBlaster(ctx, time);
    starSled(ctx, time);
    penguinDash(ctx, time);
    secondCabinet(ctx, time);
    screenLight(ctx, pose.spark === undefined ? theme.colors.violet : theme.colors.gold, 1);
    cabinet(ctx, time);
    screen(ctx, stage, time);
    controls(ctx, lean, lit);
    const stick = { x: 40.5 + lean.x, y: 53.4 + lean.y };
    const press = Math.max(0, ...lit);
    player(ctx, time, headTurn(look), stick, pressed?.at ?? stick, press);
    penguin(ctx, time, pose.cheer, look);
    pointerGlow(ctx, look);
    tapBursts(ctx, taps, time);
    footer(ctx, stage);
    ctx.restore();
  },
};

export default booth;
