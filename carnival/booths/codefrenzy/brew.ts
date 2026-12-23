/**
 * The loop each cat works through at its cauldron, from `time` alone: pour the
 * spices and fruit in, stir, let the steam rise, serve the mugs, and round
 * again. The three cats are a third of a loop apart, so one is always serving.
 */

/** How long one loop of brewing takes, in ms. */
export const BREW = 7_200;

/** The four things a cat does at its cauldron, in order. */
type BrewStage = 'pour' | 'stir' | 'steam' | 'serve';

const STAGES: readonly BrewStage[] = ['pour', 'stir', 'steam', 'serve'];

/** Where a cat is in its loop: which stage, and how far through it, from 0 to 1. */
export interface Brewing {
  stage: BrewStage;
  t: number;
}

/** Where cat `cat` (0, 1 or 2) is in its loop at `time`. */
export function brewAt(time: number, cat: number): Brewing {
  const local = (((time + (cat * BREW) / 3) % BREW) + BREW) % BREW;
  const quarter = (local / BREW) * STAGES.length;
  const n = Math.floor(quarter);
  return { stage: STAGES.at(n) ?? 'pour', t: quarter - n };
}

/** How much steam rises from a cauldron while its cat is `brewing`, from a wisp (0.25) to a billow (1). */
export function steamOf({ stage, t }: Brewing): number {
  if (stage === 'steam') return 1;
  if (stage === 'stir') return 0.25 + 0.75 * t;
  if (stage === 'serve') return 1 - 0.75 * t;
  return 0.25;
}
