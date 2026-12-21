/**
 * The animals round the fire: penguins in scarves, a polar bear and an arctic
 * fox with a bushy tail, each sitting on its log like the other guests.
 */
import { theme } from '../../../src/northpole/theme';
import { blob, type Ctx, face, line } from './brushes';
import { arms, eyes, on, type Sitter } from './characters';

const { colors } = theme;

/** A penguin in a scarf: black back, white front, gold beak and feet, flippers for arms. */
export function penguin(ctx: Ctx, s: Sitter) {
  const k = s.scale;
  for (const side of [-1, 1])
    blob(ctx, s.at.x + side * 1.2 * k, s.at.y + 0.6 * k, 1 * k, 0.5 * k, colors.gold);
  const body = on(s, 0, 4.4);
  blob(ctx, body.x, body.y, 3 * k, 4.6 * k, colors.ink);
  blob(ctx, body.x + 0.2 * k, body.y + 0.7 * k, 2 * k, 3.5 * k, colors.snow);
  arms(ctx, s, colors.ink, colors.ink, 1.3);
  face(ctx, colors.berry, [on(s, -2.3, 7.4), on(s, 2.3, 7.4), on(s, 2, 6.5), on(s, -2, 6.5)]);
  line(ctx, on(s, 1.4, 7), on(s, 2, 4.8), colors.berry, 0.9 * k);
  const head = on(s, 0, 9);
  blob(ctx, head.x, head.y, 2.3 * k, 2.1 * k, colors.ink);
  blob(ctx, head.x, head.y + 0.4 * k, 1.5 * k, 1.3 * k, colors.snow);
  eyes(ctx, s, head, 0.65);
  face(ctx, colors.gold, [
    { x: head.x - 0.6 * k, y: head.y + 0.8 * k },
    { x: head.x + 0.6 * k, y: head.y + 0.8 * k },
    { x: head.x, y: head.y + 1.9 * k },
  ]);
}

/** A polar bear: big and round, cream muzzle and a black nose, small ears, shaded on its right. */
export function bear(ctx: Ctx, s: Sitter) {
  const k = s.scale;
  const body = on(s, 0, 4.2);
  blob(ctx, body.x, body.y, 3.6 * k, 4.4 * k, colors.snow);
  blob(ctx, body.x + 1.4 * k, body.y, 2.2 * k, 4.2 * k, colors.snowShade, 0.7);
  arms(ctx, s, colors.snow, colors.snowShade, 1.8);
  const head = on(s, 0, 9.4);
  for (const side of [-1.8, 1.8])
    blob(ctx, head.x + side * k, head.y - 1.9 * k, 0.9 * k, 0.9 * k, colors.snowShade);
  blob(ctx, head.x, head.y, 2.7 * k, 2.4 * k, colors.snow);
  blob(ctx, head.x + 1 * k, head.y + 0.2 * k, 1.5 * k, 2 * k, colors.snowShade, 0.5);
  blob(ctx, head.x, head.y + 1 * k, 1.3 * k, 0.9 * k, colors.cream);
  blob(ctx, head.x, head.y + 0.6 * k, 0.5 * k, 0.35 * k, colors.ink);
  eyes(ctx, s, { x: head.x, y: head.y - 0.6 * k }, 0.9);
}

/** An arctic fox: a slim white body, a bushy tail curled round its log, tall ears and a pointed snout. */
export function fox(ctx: Ctx, s: Sitter) {
  const k = s.scale;
  const tail = on(s, -3.4, 1.6);
  blob(ctx, tail.x, tail.y, 2.6 * k, 1.5 * k, colors.snowShade);
  blob(ctx, tail.x - 1.6 * k, tail.y - 0.3 * k, 1.1 * k, 0.9 * k, colors.snowLit);
  const body = on(s, 0, 4);
  blob(ctx, body.x, body.y, 2.5 * k, 4 * k, colors.snowLit);
  blob(ctx, body.x + 1 * k, body.y, 1.4 * k, 3.8 * k, colors.snowShade, 0.6);
  arms(ctx, s, colors.snowLit, colors.snowShade, 1);
  const head = on(s, 0, 8.8);
  for (const side of [-1, 1])
    face(ctx, colors.snowLit, [
      on(s, side * 0.6, 10),
      on(s, side * 2.1, 12.6),
      on(s, side * 2, 9.4),
    ]);
  blob(ctx, head.x, head.y, 2 * k, 1.8 * k, colors.snowLit);
  face(ctx, colors.snowLit, [
    { x: head.x - 1.2 * k, y: head.y + 0.3 * k },
    { x: head.x + 1.2 * k, y: head.y + 0.3 * k },
    { x: head.x, y: head.y + 2.2 * k },
  ]);
  blob(ctx, head.x, head.y + 2.1 * k, 0.4 * k, 0.3 * k, colors.ink);
  eyes(ctx, s, head, 0.7);
}
