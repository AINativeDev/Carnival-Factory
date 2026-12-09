import { describe, expect, it } from 'vitest';
import booth from './booth';
import { orderOf, ROUND } from './game';
import { CAULDRONS } from './stand';

/** The canvas calls the booth and the diorama make, each a no-op on the stand-in. */
const CALLS = [
  'arc',
  'beginPath',
  'bezierCurveTo',
  'clip',
  'closePath',
  'drawImage',
  'ellipse',
  'fill',
  'fillRect',
  'lineTo',
  'moveTo',
  'quadraticCurveTo',
  'rect',
  'restore',
  'rotate',
  'roundRect',
  'save',
  'scale',
  'stroke',
  'translate',
];

/** A stand-in canvas that keeps every line of text written on it and ignores the rest. */
function canvas() {
  const written: string[] = [];
  const calls = Object.fromEntries(CALLS.map((name) => [name, () => undefined]));
  const ctx = {
    ...calls,
    createLinearGradient: () => ({ addColorStop: () => undefined }),
    fillText: (text: string) => written.push(text),
  } as unknown as CanvasRenderingContext2D;
  return { ctx, written };
}

/** A tap on cauldron `n` of a 400-pixel square. */
function tapOn(n: number) {
  const c = CAULDRONS.at(n) ?? { x: 50, y: 50 };
  return { x: c.x * 4, y: c.y * 4, down: true, presses: 1 };
}

describe('the Mulled Wine Station booth', () => {
  it('belongs to its folder and stands on the map as a log cabin', () => {
    expect(booth.id).toBe('codefrenzy');
    expect(booth.stall).toEqual({ shape: 'cabin', roof: 'berry', trim: 'gold' });
  });

  it('shows its name, the menu and how to play from the first frame', () => {
    const { ctx, written } = canvas();
    booth.draw(ctx, 400, 1_000);
    expect(written).toEqual(
      expect.arrayContaining([
        'Mulled Wine Station',
        'Menu',
        'Classic Red',
        'Spiced White',
        'Apple Cider',
        'alcohol-free',
        '0%',
      ]),
    );
    expect(written.some((line) => line.startsWith('Tap to help the cats'))).toBe(true);
  });

  it('serves the order from its cauldron, and ends the round with the score and play again', () => {
    const { ctx, written } = canvas();
    booth.draw(ctx, 400, 2_000, tapOn(orderOf(0)));
    booth.draw(ctx, 400, 2_100, { ...tapOn(0), presses: 0 });
    expect(written).toEqual(expect.arrayContaining(['Order up:', '+1', 'best 0']));
    booth.draw(ctx, 400, 2_000 + ROUND + 1_000, { x: 200, y: 20, down: false, presses: 0 });
    expect(written).toEqual(expect.arrayContaining(['You served 1 mug!', 'Tap to play again']));
  });

  it('owns up to a mix-up when the wrong cauldron is tapped', () => {
    const { ctx, written } = canvas();
    booth.draw(ctx, 400, 100);
    const wrong = (orderOf(0) + 1) % CAULDRONS.length;
    booth.draw(ctx, 400, 200, tapOn(wrong));
    expect(written.some((line) => line.startsWith('Oops'))).toBe(true);
  });
});
