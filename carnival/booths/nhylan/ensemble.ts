/**
 * Where everyone stands: the choir on its riser before the church, the
 * orchestra in a curve in front of them and the conductor facing them all,
 * and which penguin the pointer is nearest, so that one turns and sings out.
 */
import { iso, type Point } from '../../../src/northpole/diorama';

/** What a penguin plays: a singer holds the score, the rest an instrument. */
export type Role = 'singer' | 'violin' | 'cello' | 'flute' | 'trumpet' | 'timpani';

/** One player: their part, where they stand on the slab, how tall they are and how high their riser is. */
export interface Player {
  role: Role;
  gx: number;
  gy: number;
  h: number;
  lift: number;
}

/** The choir's riser, along the front of the church. */
export const RISER = { gx: -16, gy: -9, w: 28, d: 4, h: 2.5 };

/** The whole ensemble, choir first. */
export const PLAYERS: readonly Player[] = [
  { role: 'singer', gx: -13, gy: -7, h: 11, lift: RISER.h },
  { role: 'singer', gx: -6, gy: -7, h: 11, lift: RISER.h },
  { role: 'singer', gx: 1, gy: -7, h: 11, lift: RISER.h },
  { role: 'singer', gx: 8, gy: -7, h: 11, lift: RISER.h },
  { role: 'violin', gx: -16, gy: 5, h: 12, lift: 0 },
  { role: 'cello', gx: -6, gy: 12, h: 12, lift: 0 },
  { role: 'flute', gx: 0, gy: 5, h: 12, lift: 0 },
  { role: 'trumpet', gx: 9, gy: 1, h: 12, lift: 0 },
  { role: 'timpani', gx: 16, gy: -4, h: 12, lift: 0 },
];

/** The conductor, at the front facing them all. */
export const CONDUCTOR = { gx: 15, gy: 17, h: 13 };

/** How close, in the square's units, the pointer must be to a penguin for it to notice. */
const NOTICE = 8;

/** Where a player's feet are on screen. */
export function feetOf(player: Player): Point {
  return iso(player.gx, player.gy, player.lift);
}

/** The middle of a player, where the pointer would be over them. */
function middleOf(player: Player): Point {
  const feet = feetOf(player);
  return { x: feet.x, y: feet.y - player.h / 2 };
}

/** The index of the player nearest `point`, if one is close enough to notice it, else -1. */
export function listener(point: Point | undefined): number {
  if (!point) return -1;
  let best = -1;
  let nearest = NOTICE;
  PLAYERS.forEach((player, n) => {
    const middle = middleOf(player);
    const away = Math.hypot(middle.x - point.x, middle.y - point.y);
    if (away < nearest) {
      nearest = away;
      best = n;
    }
  });
  return best;
}
