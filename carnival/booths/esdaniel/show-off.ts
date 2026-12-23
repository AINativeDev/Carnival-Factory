/**
 * The cart showing off while nobody plays, as it does on the map: every few
 * seconds one apple lets a spell out on its own, so the booth is casting
 * from its very first second.
 */
import type { Point } from '../../../src/northpole/diorama';
import { APPLES, spellFor } from './apples';
import { CAST_LIFE, type Cast } from './game';

/** How often an apple casts a spell on its own, in ms. */
export const SHOW_OFF = 4_200;
/** How far into each turn the spell comes, so the first one is out within a second. */
const FIRST = 600;

/** The spell in the air at `time` while nobody plays, from the apples at `points`, or none between spells. */
export function showOff(time: number, points: readonly Point[]): Cast | undefined {
  const turn = Math.floor((time - FIRST) / SHOW_OFF);
  const at = turn * SHOW_OFF + FIRST;
  if (turn < 0 || time - at >= CAST_LIFE) return undefined;
  const apple = (turn * 2) % APPLES;
  const from = points.at(apple);
  if (!from) return undefined;
  return { at, x: from.x, y: from.y, spell: spellFor(apple, turn) };
}
