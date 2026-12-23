import { describe, expect, it } from 'vitest';
import booth from './booth';
import { PICK_LIFE } from './flight';
import { CHEER } from './game';
import { TREE_APPLES } from './orchard';
import { holding } from './trips';

describe('the candy apple stand', () => {
  it('is the booth of its folder, standing as a berry striped stall', () => {
    expect(booth.id).toBe('nejcs');
    expect(booth.stall).toEqual({ shape: 'stall', roof: 'berry', trim: 'snow' });
  });
});

describe('the candy apple in the guest’s hand', () => {
  const picks = [
    { at: 0, apple: 0, good: true },
    { at: 0, apple: 1, good: false },
  ];

  it('is the colour of the right apple once it reaches them, until they stop cheering', () => {
    expect(holding(picks, PICK_LIFE - 1)).toBeUndefined();
    expect(holding(picks, PICK_LIFE)).toBe(TREE_APPLES.at(0)?.colour);
    expect(holding(picks, PICK_LIFE + CHEER)).toBeUndefined();
  });

  it('is never a wrong apple, which goes on the rack instead', () => {
    expect(holding([{ at: 0, apple: 1, good: false }], PICK_LIFE)).toBeUndefined();
  });
});
