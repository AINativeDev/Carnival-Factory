/**
 * The two characters of Frost Smash, the cabinet's own game, as pixel art: each
 * sprite a list of rows, one letter a pixel, painted in the colour `INKS`
 * gives it. They are original characters in the spirit of the arcade
 * classics: a martial artist in a headband, facing right, and a big bearded
 * wrestler, facing left, who cheers the hero on.
 */
import { theme } from '../../../src/northpole/theme';

const { colors } = theme;

/** The colour each letter of a sprite paints; a dot stays clear. */
export const INKS: ReadonlyMap<string, string> = new Map([
  ['k', colors.ink],
  ['b', colors.berry],
  ['s', colors.horizon],
  ['w', colors.cream],
  ['d', colors.snowShade],
  ['c', colors.cocoa],
  ['g', colors.gold],
  ['r', colors.violet],
]);

/** The hero standing guard, fist forward. */
export const HERO_GUARD: readonly string[] = [
  '....kkkk...',
  '...kkkkkk..',
  '.bbbbbbbbb.',
  'b..ssssks..',
  '...ssssss..',
  '....ssss...',
  '..wwwwwww..',
  '.wwwwwwwwss',
  '.wwdwwwww..',
  '..wwwwww...',
  '..kkkkkk...',
  '..wwwwwdw..',
  '..www.www..',
  '.www...www.',
  '.ss.....ss.',
];

/** The hero in the rising uppercut, fist high over the head. */
export const HERO_UPPERCUT: readonly string[] = [
  '.........ss',
  '........ss.',
  '....kkkkws.',
  '...kkkkkkw.',
  '.bbbbbbbbw.',
  'b..sssskw..',
  '...sssssw..',
  '....ssssw..',
  '..wwwwwww..',
  '..wdwwwww..',
  '..wwwwww...',
  '..kkkkkk...',
  '...wwwwww..',
  '...ww.www..',
  '..ww...ww..',
  '..ss....ss.',
];

/** The wrestler, big and bearded, arms wide. */
export const WRESTLER: readonly string[] = [
  '.....kkkk.....',
  '....ssssss....',
  '...ksskssks...',
  '...ssssssss...',
  '...cccccccc...',
  '..scccccccccs.',
  '.ssscccccccsss',
  'sssssccccsssss',
  'ss.ssssssss.ss',
  'ss.ssssssss.ss',
  'ss.ssssssss.ss',
  '...gggggggg...',
  '...rrrrrrrr...',
  '...rrr..rrr...',
  '...sss..sss...',
  '...sss..sss...',
  '..kkkk..kkkk..',
];

/** How many pixels tall a sprite is and how wide its widest row. */
export function spriteSize(rows: readonly string[]): { w: number; h: number } {
  return { w: Math.max(0, ...rows.map((row) => row.length)), h: rows.length };
}
