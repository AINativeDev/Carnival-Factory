import { describe, expect, it } from 'vitest';
import { advance, newRing } from './act';
import { baubleAt } from './throws';

/** A frame's taps at (x, y) in a square 100 pixels across. */
const press = (x: number, y: number, presses: number) => ({ x, y, down: true, presses });

describe('a busy frame', () => {
  it('taps once for every tap it carries, where the pointer is now', () => {
    const ring = advance(newRing(0), 0, press(10, 10, 1), 100);
    const toss = ring.act.balls.at(0);
    if (!toss) throw new Error('no bauble');
    const time = toss.at + toss.dur * 0.8;
    const p = baubleAt(toss, time);
    // Two baubles falling together, so two taps catch both and a third misses.
    const taps = (presses: number) => {
      const busy = { ...ring, act: { ...ring.act, balls: [toss, toss] } };
      return advance(busy, time, press(p.x, p.y, presses), 100).act;
    };
    expect(taps(1)).toMatchObject({ catches: 1, streak: 1 });
    expect(taps(2)).toMatchObject({ catches: 2, streak: 2 });
    expect(taps(3)).toMatchObject({ catches: 2, streak: 0 });
  });

  it('starts one act however many taps open it', () => {
    const act = advance(newRing(0), 0, press(50, 50, 3), 100).act;
    expect(act).toMatchObject({ visitor: true, catches: 0, pop: null });
  });
});
