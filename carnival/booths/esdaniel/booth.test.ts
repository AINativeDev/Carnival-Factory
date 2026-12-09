import { describe, expect, it } from 'vitest';
import booth from './booth';

/** The canvas calls the booth and the diorama make, each a no-op on the stand-in. */
const CALLS = [
  'arc',
  'beginPath',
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

const tap = (x: number, y: number) => ({ x, y, down: true, presses: 1 });

describe('the Magical Toffee Apples booth', () => {
  it('belongs to its folder and stands on the map as a berry market stall', () => {
    expect(booth.id).toBe('esdaniel');
    expect(booth.stall).toEqual({ shape: 'stall', roof: 'berry', trim: 'snow' });
  });

  it('shows its name and how to play from the first frame, with a spell already out', () => {
    const { ctx, written } = canvas();
    booth.draw(ctx, 400, 1_000);
    expect(written).toEqual(
      expect.arrayContaining(['Magical', 'Toffee Apples', 'Everyone stop and party!']),
    );
    expect(written.some((line) => line.startsWith('Catch the cart!'))).toBe(true);
  });

  it('starts a round on a tap, and ends it with the score and play again', () => {
    const { ctx, written } = canvas();
    booth.draw(ctx, 400, 2_000, tap(8, 8));
    expect(written).toContain('best 0');
    booth.draw(ctx, 400, 40_000, { x: 200, y: 200, down: false, presses: 0 });
    expect(written).toEqual(expect.arrayContaining(['You cast 0 spells!', 'Tap to play again']));
  });
});
