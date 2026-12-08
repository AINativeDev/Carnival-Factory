import { describe, expect, it } from 'vitest';
import type { Ctx } from './brushes';
import { bellFlash, bellSwing, drawScarfBell, scarfBell } from './bell';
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

describe('bellFlash', () => {
  it('flashes at its brightest the moment the robin hops', () => {
    expect(bellFlash({ ...standing, seconds: 0 })).toBeCloseTo(1);
    expect(bellFlash({ ...standing, seconds: HOP * 2 })).toBeCloseTo(1);
  });

  it('fades fast, and is dark again long before the next hop', () => {
    expect(bellFlash({ ...standing, seconds: 0.05 })).toBeLessThan(1);
    expect(bellFlash({ ...standing, seconds: 0.05 })).toBeGreaterThan(0.4);
    expect(bellFlash({ ...standing, seconds: HOP * 0.5 })).toBeLessThan(0.05);
    expect(bellFlash({ ...standing, seconds: HOP * 0.97 })).toBe(0);
  });

  it('flashes on every hop alike', () => {
    expect(bellFlash({ ...standing, seconds: HOP * 5 + 0.03 })).toBeCloseTo(
      bellFlash({ ...standing, seconds: 0.03 }),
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

/** Draws the bell on a canvas that only records each fill's colour and how opaque it was. */
function bellFills(robin: Robin) {
  const fills: { color: string; alpha: number }[] = [];
  const ignore = () => undefined;
  const canvas = {
    fillStyle: '',
    globalAlpha: 1,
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
      fills.push({ color: canvas.fillStyle, alpha: canvas.globalAlpha });
    },
  };
  drawScarfBell(canvas as unknown as Ctx, 100, robin);
  expect(canvas.globalAlpha).toBe(1);
  return fills;
}

describe('drawing the bell', () => {
  it('paints a gold bell on its loop', () => {
    expect(bellFills(standing).map((fill) => fill.color)).toContain('#f4c542');
  });

  it('shines with a bright halo as the robin hops, and none while it stands', () => {
    const halo = (robin: Robin) => bellFills(robin).filter((fill) => fill.alpha < 1);
    expect(halo({ ...standing, seconds: HOP * 0.97 })).toHaveLength(0);
    const flashing = halo({ ...standing, seconds: 0 });
    expect(flashing.length).toBeGreaterThan(0);
    expect(flashing.map((fill) => fill.color)).toContain('#fff4e2');
  });
});
