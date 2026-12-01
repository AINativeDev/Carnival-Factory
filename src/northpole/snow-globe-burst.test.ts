import { describe, expect, it } from 'vitest';
import { drawingOf } from '../test-support/recording-canvas';
import { PLAY } from './globe-play';
import {
  BURST,
  drawFlash,
  drawPuff,
  drawSparkles,
  drawWindGlow,
  puffFlake,
  windGlow,
} from './snow-globe-burst';
import { seeded } from './snow-globe-shake';
import { theme } from './theme';

const { colors } = theme;
const alphas = (calls: ReturnType<typeof drawingOf>) =>
  calls.filter(([name]) => name === '=globalAlpha').map(([, alpha]) => alpha);

describe("the snow globe's glow and burst", () => {
  it('glows greener with every click, brightest mid-burst, never past 0.4', () => {
    expect(windGlow(0, 0)).toBe(0);
    expect(windGlow(2, 0)).toBeCloseTo(0.16);
    expect(windGlow(0, 1)).toBeCloseTo(0.3);
    expect(windGlow(1, 0.5)).toBeCloseTo(0.23);
    expect(windGlow(4, 1)).toBe(0.4);
  });

  it('fills the glass with the glow, and nothing when there is none', () => {
    expect(
      drawingOf((ctx) => {
        drawWindGlow(ctx, -40, 36, 0);
      }),
    ).toEqual([]);
    expect(
      drawingOf((ctx) => {
        drawWindGlow(ctx, -40, 36, 0.2);
      }),
    ).toEqual([
      ['=globalAlpha', 0.2],
      ['=fillStyle', colors.aurora],
      ['fillRect', -36, -76, 72, 72],
      ['=globalAlpha', 1],
    ]);
  });

  it('flashes white over its first 300 ms', () => {
    expect(BURST.flash).toBe(300);
    expect(
      drawingOf((ctx) => {
        drawFlash(ctx, -40, 36, 300);
      }),
    ).toEqual([]);
    expect(
      drawingOf((ctx) => {
        drawFlash(ctx, -40, 36, 150);
      }),
    ).toEqual([
      ['=globalAlpha', 0.3],
      ['=fillStyle', colors.snowLit],
      ['beginPath'],
      ['arc', 0, -40, 36, 0, Math.round(Math.PI * 2 * 1e6) / 1e6],
      ['fill'],
      ['=globalAlpha', 1],
    ]);
  });

  it('rings the mark with sparkles as the pieces lock, spreading and fading', () => {
    expect(
      drawingOf((ctx) => {
        drawSparkles(ctx, { x: 0, y: 0 }, 2, PLAY.burst * 0.8);
      }),
    ).toEqual([]);
    const calls = drawingOf((ctx) => {
      drawSparkles(ctx, { x: 5, y: -10 }, 2, PLAY.burst * 0.9);
    });
    expect(calls.slice(0, 2)).toEqual([
      ['=fillStyle', colors.aurora],
      ['=globalAlpha', 0.5],
    ]);
    const arcs = calls.filter(([name]) => name === 'arc');
    expect(arcs).toHaveLength(BURST.sparkles);
    // Half way through the lock, the ring is 15 logo units out, at twice the scale.
    expect(arcs[0]).toEqual(['arc', 35, -10, 1.8, 0, Math.round(Math.PI * 2 * 1e6) / 1e6]);
    expect(arcs[3]?.[1]).toBeCloseTo(5);
    expect(arcs[3]?.[2]).toBeCloseTo(20);
    expect(calls.at(-1)).toEqual(['=globalAlpha', 1]);
  });

  it('throws a puff of snow up out of the top, which falls back over the roof', () => {
    expect(puffFlake(0, 0, -80)).toEqual({ x: 0, y: -80 });
    const up = puffFlake(2, 500, -80);
    expect(up.x).toBeCloseTo((seeded(2, 11) * 2 - 1) * 40);
    expect(up.y).toBeCloseTo(-80 - (0.12 + seeded(2, 12) * 0.08) * 500 + 0.00007 * 250_000);
    expect(puffFlake(2, 2_500, -80).y).toBeGreaterThan(up.y);
    const calls = drawingOf((ctx) => {
      drawPuff(ctx, -80, PLAY.burst / 2);
    });
    expect(calls.filter(([name]) => name === 'arc')).toHaveLength(BURST.puff);
    expect(alphas(calls)).toEqual([0.5, 1]);
    const first = calls.find(([name]) => name === 'arc') ?? [];
    expect(first[3]).toBeCloseTo(1.2 + seeded(0, 13));
    expect(calls[0]).toEqual(['=fillStyle', colors.snowLit]);
  });
});
