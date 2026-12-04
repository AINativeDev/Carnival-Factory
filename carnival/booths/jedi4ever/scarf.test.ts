import { describe, expect, it } from 'vitest';
import type { Ctx } from './brushes';
import { robinAt, type Robin } from './robin';
import { drawScarfKnot, drawScarfTail, scarfKnot, scarfTail } from './scarf';

const standing: Robin = { x: 50, y: 88, lift: 0, heading: 1, seconds: 1 };
const hopping: Robin = { ...standing, lift: 3.5 };

describe('scarfTail', () => {
  it('starts at the knot round the robin’s neck', () => {
    const [first] = scarfTail(standing, 100);
    expect(first).toEqual(scarfKnot(standing, 100));
  });

  it('trails behind the robin, whichever way it hops', () => {
    for (const heading of [1, -1] as const) {
      const robin = { ...standing, heading };
      const [knotX] = scarfKnot(robin, 100);
      const tail = scarfTail(robin, 100).slice(1);
      expect(tail.length).toBeGreaterThan(2);
      tail.forEach(([x]) => {
        expect((x - knotX) * heading).toBeLessThan(0);
      });
    }
  });

  it('flutters: the same robin’s scarf waves differently a moment later', () => {
    const later = { ...standing, seconds: 1.1 };
    expect(scarfTail(later, 100)).not.toEqual(scarfTail(standing, 100));
  });

  it('streams out further while the robin is in the air than on the ground', () => {
    const reach = (robin: Robin) => {
      const tail = scarfTail(robin, 100);
      const [knotX] = scarfKnot(robin, 100);
      return Math.abs((tail.at(-1)?.[0] ?? knotX) - knotX);
    };
    expect(reach(hopping)).toBeGreaterThan(reach(standing));
  });

  it('droops lower on the ground than in the air', () => {
    const drop = (robin: Robin) => {
      const [, knotY] = scarfKnot(robin, 100);
      return (scarfTail(robin, 100).at(-1)?.[1] ?? knotY) - knotY;
    };
    expect(drop(standing)).toBeGreaterThan(drop(hopping));
  });

  it('stays tiny and scales with the square', () => {
    const robin = robinAt(100, 1);
    const big = robinAt(400, 1);
    expect(robin && big).toBeTruthy();
    if (!robin || !big) return;
    const small = scarfTail(robin, 100);
    const large = scarfTail(big, 400);
    small.forEach(([x, y], i) => {
      expect(large[i]?.[0]).toBeCloseTo(x * 4);
      expect(large[i]?.[1]).toBeCloseTo(y * 4);
    });
    const [knotX] = scarfKnot(robin, 100);
    small.forEach(([x]) => {
      expect(Math.abs(x - knotX)).toBeLessThan(6);
    });
  });
});

describe('drawing the scarf', () => {
  it('paints the tail and the knot in the robin’s red', () => {
    const fills: string[] = [];
    const ignore = () => undefined;
    const canvas = {
      fillStyle: '',
      beginPath: ignore,
      closePath: ignore,
      moveTo: ignore,
      lineTo: ignore,
      ellipse: ignore,
      fill() {
        fills.push(canvas.fillStyle);
      },
    };
    drawScarfTail(canvas as unknown as Ctx, 100, standing);
    drawScarfKnot(canvas as unknown as Ctx, 100, standing);
    expect(fills.length).toBeGreaterThan(2);
    expect(fills).toContain('#d7263d');
  });
});
