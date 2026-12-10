import { describe, expect, it } from 'vitest';
import {
  cheerOf,
  discoOf,
  flareOf,
  KINDS,
  LENGTH,
  latest,
  logFlight,
  pick,
  progress,
  tumbleOf,
} from './surprises';

describe('the five surprises', () => {
  it('are sparks, disco, a cheer, a tumble and a new log', () => {
    expect(KINDS).toEqual(['sparks', 'disco', 'cheer', 'tumble', 'log']);
  });

  it('pick each of the five over many taps, and never the one just played', () => {
    const seen = new Set<string>();
    let previous: (typeof KINDS)[number] | undefined;
    for (let n = 0; n < 60; n++) {
      const kind = pick(1_000 + n * 337, n, previous);
      expect(kind).not.toBe(previous);
      seen.add(kind);
      previous = kind;
    }
    expect(seen.size).toBe(5);
  });

  it('pick the same surprise for the same tap', () => {
    expect(pick(4_242, 3)).toBe(pick(4_242, 3));
  });

  it('run from their start to their length, and are over after', () => {
    const s = { kind: 'cheer', at: 1_000 } as const;
    expect(progress(s, 999)).toBeUndefined();
    expect(progress(s, 1_000)).toBe(0);
    expect(progress(s, 1_000 + LENGTH.cheer / 2)).toBe(0.5);
    expect(progress(s, 1_001 + LENGTH.cheer)).toBeUndefined();
  });

  it('find the latest surprise of a kind still playing', () => {
    const list = [
      { kind: 'sparks', at: 0 },
      { kind: 'disco', at: 100 },
      { kind: 'sparks', at: 500 },
    ] as const;
    expect(latest(list, 'sparks', 600)).toBeCloseTo(100 / LENGTH.sparks);
    expect(latest(list, 'log', 600)).toBeUndefined();
    expect(latest(list, 'disco', 100 + LENGTH.disco + 1)).toBeUndefined();
  });

  it('tip the penguin back off its log, keep it down a moment, then hop it up again', () => {
    expect(tumbleOf(0).tilt).toBe(0);
    expect(tumbleOf(0.2).tilt).toBeCloseTo(1);
    expect(tumbleOf(0.35).tilt).toBe(1);
    expect(tumbleOf(0.75).tilt).toBeCloseTo(0);
    expect(tumbleOf(0.875).hop).toBeGreaterThan(0.9);
    expect(tumbleOf(1)).toEqual({ tilt: 0, hop: 0 });
  });

  it('throw the log in an arc from the woodpile onto the fire, which flares as it lands', () => {
    const from = { x: 20, y: 60 };
    const to = { x: 50, y: 64 };
    expect(logFlight(0, from, to)).toEqual(from);
    expect(logFlight(0.2, from, to)?.y).toBeLessThan(from.y);
    expect(logFlight(0.4, from, to)).toEqual(to);
    expect(logFlight(0.5, from, to)).toBeUndefined();
    expect(flareOf(0.3)).toBe(0);
    expect(flareOf(0.4)).toBe(1);
    expect(flareOf(1)).toBe(0);
  });

  it('fade the disco in and out, and bounce the cheer while its bubble shows', () => {
    expect(discoOf(0)).toBe(0);
    expect(discoOf(0.5)).toBe(1);
    expect(discoOf(1)).toBe(0);
    expect(cheerOf(0.5).bubble).toBe(1);
    expect(cheerOf(1).bubble).toBe(0);
    expect(cheerOf(0).bounce).toBe(0);
  });
});
