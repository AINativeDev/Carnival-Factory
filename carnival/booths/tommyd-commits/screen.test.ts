import { describe, expect, it } from 'vitest';
import { SCREEN, tapsOnScreen } from './screen';

describe('the screen', () => {
  it('counts the taps that land on the screen, at any size', () => {
    const middle = { x: SCREEN.x + SCREEN.w / 2, y: SCREEN.y + SCREEN.h / 2 };
    expect(tapsOnScreen({ ...middle, down: true, presses: 2 }, 100)).toBe(2);
    expect(tapsOnScreen({ x: middle.x * 4, y: middle.y * 4, down: false, presses: 1 }, 400)).toBe(
      1,
    );
  });

  it('ignores taps on the seats, the marquee or the snow, and no pointer at all', () => {
    expect(tapsOnScreen({ x: 50, y: 80, down: true, presses: 1 }, 100)).toBe(0);
    expect(tapsOnScreen({ x: 50, y: SCREEN.y - 4, down: true, presses: 1 }, 100)).toBe(0);
    expect(tapsOnScreen({ x: SCREEN.x - 1, y: 30, down: true, presses: 1 }, 100)).toBe(0);
    expect(tapsOnScreen({ x: SCREEN.x + SCREEN.w + 1, y: 30, down: true, presses: 1 }, 100)).toBe(
      0,
    );
    expect(tapsOnScreen({ x: 50, y: SCREEN.y + SCREEN.h + 1, down: true, presses: 1 }, 100)).toBe(
      0,
    );
    expect(tapsOnScreen(undefined, 100)).toBe(0);
  });

  it('counts a tap right on the screen edge', () => {
    expect(tapsOnScreen({ x: SCREEN.x, y: SCREEN.y, down: true, presses: 1 }, 100)).toBe(1);
    const corner = { x: SCREEN.x + SCREEN.w, y: SCREEN.y + SCREEN.h };
    expect(tapsOnScreen({ ...corner, down: true, presses: 1 }, 100)).toBe(1);
  });
});
