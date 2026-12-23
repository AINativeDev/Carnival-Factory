import type { NorthPoleSquare } from '../../../src/northpole/square';
import { theme } from '../../../src/northpole/theme';
import { type Air, restAir, roundAir } from './air';
import { disc, sparkle } from './brushes';
import { cave, fairyDust } from './cave';
import { elf } from './elf';
import { bursts, icicle, shatter, snowball } from './falling';
import { advance, newGame, RUN_LINE } from './game';
import { hud, sign } from './hud';
import { FLOOR } from './icicles';
import type { Game } from './round';
import { opening } from './opening';
import { rocks } from './rocks';

const { colors } = theme;

let game: Game | undefined;

/** Draws a frame's pointer as fairy light: a spark to aim with up in the cave, a glow on the floor to run to. */
function pointerLight(ctx: CanvasRenderingContext2D, here: { x: number; y: number }, time: number) {
  if (here.y < RUN_LINE) {
    sparkle(ctx, here.x, here.y, 1.6 + 0.3 * Math.sin(time / 300), colors.glow, 0.85);
    return;
  }
  disc(ctx, here.x, FLOOR + 1, 3, colors.mint, 0.25);
}

/**
 * A fairytale ice cave with the northern lights and an ice castle beyond its
 * mouth. Icicles tremble loose from the ceiling: a little elf dodges them,
 * hides behind ice rocks that crack and grow back, and shatters them with
 * snowballs.
 */
const booth: NorthPoleSquare = {
  id: 'graifar-pub',
  name: 'Icicle Invaders',
  description:
    'A fairytale ice cave where icicles fall: dodge them, hide behind ice rocks and shatter them with snowballs.',
  stall: { shape: 'igloo', roof: 'ice', trim: 'violet' },
  draw(ctx, size, time, pointer, keys) {
    game = advance(game ?? newGame(time), time, pointer, size, keys);
    const now = game;
    const here = pointer ? { x: (pointer.x * 100) / size, y: (pointer.y * 100) / size } : undefined;
    const air: Air = now.phase === 'rest' ? restAir(time) : roundAir(now, time, here);
    ctx.save();
    ctx.scale(size / 100, size / 100);
    ctx.beginPath();
    ctx.rect(0, 0, 100, 100);
    ctx.clip();
    cave(ctx, time);
    opening(ctx, time);
    sign(ctx, time);
    fairyDust(ctx, time);
    elf(ctx, { ...air.elf, look: here }, time);
    rocks(ctx, now.rocks, time);
    for (const one of air.icicles) icicle(ctx, one.icicle, time, one.aimed);
    for (const ball of air.snowballs) snowball(ctx, ball.from, ball.x, ball.y, ball.p);
    for (const burst of air.shatters) shatter(ctx, burst.x, burst.y, burst.age);
    bursts(ctx, now.bursts, time);
    if (here) pointerLight(ctx, here, time);
    hud(ctx, now, time);
    ctx.restore();
  },
};

export default booth;
