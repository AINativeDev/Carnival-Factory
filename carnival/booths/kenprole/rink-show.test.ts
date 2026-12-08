import { describe, expect, it } from 'vitest';
import { AUTO, advance, newRink, type Rink } from './rink-show';

/** A frame with nobody there. */
const quiet = (rink: Rink, time: number) => advance(rink, time, undefined, 200);

describe('the shows nobody calls for', () => {
  it('are timed from time, whichever frames were drawn', () => {
    const late = quiet(quiet(newRink(), AUTO + 1), AUTO * 2 + 900);
    expect(late.showAt).toBe(AUTO * 2);
    expect(quiet(quiet(quiet(newRink(), AUTO + 1), AUTO * 2 + 2), AUTO * 2 + 900)).toEqual(late);
  });

  it('start right on the beat, however the rink got there', () => {
    const direct = quiet(newRink(), AUTO * 2);
    expect(direct.showAt).toBe(AUTO * 2);
    expect(quiet(quiet(newRink(), AUTO + 1), AUTO * 2)).toEqual(direct);
    expect(quiet(newRink(), AUTO).showAt).toBe(AUTO);
  });
});
