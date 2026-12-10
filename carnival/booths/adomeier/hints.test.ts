import { describe, expect, it } from 'vitest';
import { fishFor } from './catch';
import { type Game, newGame, SHOW } from './game';
import { catchText, hint } from './hints';

const base: Game = newGame(0);
const sat: Game = { ...base, stout: 0, chair: 1 };

describe('the line at the foot', () => {
  it('walks a new visitor through the stout, the chair and the rod', () => {
    expect(hint(base, 100)).toBe('Tap a barrel to pick your stout');
    expect(hint({ ...base, stout: 2 }, 100)).toBe('Now tap a chair by the ice');
    expect(hint(sat, 100)).toBe('Tap your rod to jig the line');
  });

  it('says to watch the bobber after a jig, and to tap now while a fish bites', () => {
    const line = { jig: 100, seed: 1, bite: 1000 };
    expect(hint({ ...sat, line }, 500)).toBe('Jigging... watch the bobber');
    expect(hint({ ...sat, line }, 1200)).toBe('Fish on! Tap now!');
  });

  it('tells what happened for a while, then goes back to the next step', () => {
    const perch = fishFor(0, 0);
    expect(hint({ ...sat, outcome: { kind: 'caught', fish: perch, at: 100 } }, 200)).toBe(
      'Perch, 6 in! Tap to jig again',
    );
    expect(hint({ ...sat, outcome: { kind: 'escaped', at: 100 } }, 200)).toBe(
      'It got away! Tap to jig again',
    );
    expect(hint({ ...sat, outcome: { kind: 'quiet', at: 100 } }, 200)).toBe(
      'No bites yet. Jig again!',
    );
    expect(hint({ ...base, outcome: { kind: 'nudge', at: 100 } }, 200)).toBe(
      'Pick a stout from a barrel first',
    );
    expect(hint({ ...sat, outcome: { kind: 'quiet', at: 100 } }, 100 + SHOW + 1)).toBe(
      'Tap your rod to jig the line',
    );
  });

  it('writes a catch as its name and inches', () => {
    expect(catchText(fishFor(0.7, 0.5))).toBe('Walleye, 21 in');
    expect(catchText(undefined)).toBe('none yet');
  });
});
