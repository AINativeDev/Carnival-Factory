/**
 * What the station pours: three mulled wines, one of them alcohol-free so
 * everyone can have a mug, each brewed in its own cauldron. The menu board,
 * the cauldrons' tags and the orders all read from here.
 */
import { theme } from '../../../src/northpole/theme';

const { colors } = theme;

/** One flavour on the menu: its full name, the word on its cauldron's tag and its colour in the mug. */
export interface Flavour {
  name: string;
  tag: string;
  colour: string;
  alcoholFree: boolean;
}

/** The first flavour, the house red. */
const CLASSIC_RED: Flavour = {
  name: 'Classic Red',
  tag: 'Red',
  colour: colors.berry,
  alcoholFree: false,
};

/** The menu, in the order the cauldrons stand from left to right. */
export const FLAVOURS: readonly Flavour[] = [
  CLASSIC_RED,
  { name: 'Spiced White', tag: 'White', colour: colors.gold, alcoholFree: false },
  { name: 'Apple Cider', tag: 'Apple', colour: colors.gingerbread, alcoholFree: true },
];

/** The flavour in cauldron `n`, or the first one for a number off the menu. */
export function flavourOf(n: number): Flavour {
  return FLAVOURS.at(n) ?? CLASSIC_RED;
}
