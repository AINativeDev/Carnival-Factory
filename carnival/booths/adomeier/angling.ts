/**
 * How the visitor's fishing looks at each moment, worked out from the game:
 * the rod lifting on a jig, bending as a fish takes the bobber under, held
 * high with a landed fish on the line, and the stout glass filling as the
 * tap pours. Plain functions, so the drawing only paints what they say.
 */
import type { Fish } from './catch';
import { biting, type Game, SHOW } from './game';

/** How long, in ms, the rod takes to lift and drop on a jig. */
export const JIG = 450;
/** How long, in ms, a barrel's tap takes to fill a glass. */
export const POUR = 1200;

/** How high the visitor's rod tip is raised above its rest, and how far under (0 to 1) the bobber is. */
export interface RodPose {
  lift: number;
  dip: number;
}

/** The fish the visitor just landed and how long ago, while it's still on show. */
export function landed(game: Game, time: number): { fish: Fish; age: number } | undefined {
  const { outcome } = game;
  if (outcome?.kind !== 'caught') return undefined;
  const age = time - outcome.at;
  return age <= SHOW ? { fish: outcome.fish, age } : undefined;
}

/** Whether the visitor's line is out of the water at `time`, holding a landed fish up. */
export function reeledIn(game: Game, time: number): boolean {
  return !game.line && landed(game, time) !== undefined;
}

/** The visitor's rod and bobber at `time`. */
export function rodPose(game: Game, time: number): RodPose {
  const { line } = game;
  if (line && biting(line, time)) return { lift: -1.2 + Math.sin(time / 90) * 0.4, dip: 1 };
  if (line && time - line.jig <= JIG)
    return { lift: Math.sin(((time - line.jig) / JIG) * Math.PI) * 2.4, dip: 0 };
  if (reeledIn(game, time)) return { lift: 4, dip: 0 };
  return { lift: 0, dip: 0 };
}

/** How full the stout glass is at `time`, 0 to 1, or undefined before a stout is poured. */
export function pourOf(game: Game, time: number): number | undefined {
  if (game.poured === undefined) return undefined;
  return Math.max(0, Math.min(1, (time - game.poured) / POUR));
}
