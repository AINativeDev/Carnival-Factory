import { describe, expect, it } from 'vitest';
import type { Ctx } from './brushes';
import { bellSwing, drawScarfBell, scarfBell } from './bell';
import { HOP, type Robin } from './robin';
import { scarfTail } from './scarf';

const standing: Robin = { x: 50, y: 88, lift: 0, heading: 1, seconds: 1 };

describe('bellSwing', () => {
  it('swings back from straight down the moment the robin hops', () => {
    expect(bellSwing({ ...standing, seconds: 0 })).toBeCloseTo(0);
    expect(bellSwing({ ...standing, seconds: 0.05 })).toBeLessThan(-0.1);
  });

  it('swings behind the robin, whichever way it hops', () => {
    const left = bellSwing({ ...standing, heading: -1, seconds: 0.05 });
    expect(left).toBeGreaterThan(0.1);
    expect(left).toBeCloseTo(-bellSwing({ ...standing, seconds: 0.05 }));
  });

  it('swings only a little, and settles before the next hop', () => {
    for (let s = 0; s < HOP * 4; s += 0.01) {
      expect(Math.abs(bellSwing({ ...standing, seconds: s }))).toBeLessThan(0.6);
    }
    const settling = Math.abs(bellSwing({ ...standing, seconds: HOP * 0.97 }));
    expect(settling).toBeLessThan(0.08);
  });

  it('gets the same kick on every hop', () => {
    const into = 0.07;
    expect(bellSwing({ ...standing, seconds: HOP * 3 + into })).toBeCloseTo(
      bellSwing({ ...standing, seconds: into }),
    );
  });
});

describe('scarfBell', () => {
  it('hangs from the end of the scarf’s tail', () => {
    const bell = scarfBell(standing, 100);
    const end = scarfTail(standing, 100).at(-1);
    expect(end).toBeDefined();
    expect(bell.hookX).toBeCloseTo(end?.[0] ?? 0);
    expect(bell.hookY).toBeCloseTo(end?.[1] ?? 0);
  });

  it('hangs straight down at rest and out behind while swinging', () => {
    const still = scarfBell({ ...standing, seconds: 0 }, 100);
    expect(still.x).toBeCloseTo(still.hookX);
    expect(still.y).toBeGreaterThan(still.hookY);
    const swung = scarfBell({ ...standing, seconds: 0.05 }, 100);
    expect(swung.x).toBeLessThan(swung.hookX);
  });

  it('stays tiny and scales with the square', () => {
    const small = scarfBell(standing, 100);
    const big = scarfBell({ ...standing, x: 200, y: 352 }, 400);
    expect(big.radius).toBeCloseTo(small.radius * 4);
    expect(small.radius).toBeLessThan(1);
  });
});

describe('drawing the bell', () => {
  it('paints a gold bell on its loop', () => {
    const fills: string[] = [];
    const ignore = () => undefined;
    const canvas = {
      fillStyle: '',
      strokeStyle: '',
      lineWidth: 0,
      beginPath: ignore,
      closePath: ignore,
      moveTo: ignore,
      lineTo: ignore,
      quadraticCurveTo: ignore,
      arc: ignore,
      ellipse: ignore,
      stroke: ignore,
      save: ignore,
      restore: ignore,
      translate: ignore,
      rotate: ignore,
      fill() {
        fills.push(canvas.fillStyle);
      },
    };
    drawScarfBell(canvas as unknown as Ctx, 100, standing);
    expect(fills).toContain('#f4c542');
  });
});
