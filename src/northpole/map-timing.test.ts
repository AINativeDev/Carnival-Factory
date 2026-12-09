// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { MapRun } from './map-state';
import { timeFrame } from './map-timing';

afterEach(() => {
  vi.restoreAllMocks();
});

/** Just what timing a frame touches of a running map. */
const timed = () => {
  const canvas = document.createElement('canvas');
  return { canvas, frames: 0, slowest: 0, recent: [] as number[] };
};

/** Times one frame for each length in `spent`, as if each began at 0. */
const draw = (m: ReturnType<typeof timed>, spent: number[]) => {
  for (const ms of spent) {
    vi.spyOn(performance, 'now').mockReturnValue(ms);
    timeFrame(m as unknown as MapRun, 0);
  }
};

describe("timing the map's frames", () => {
  it('times nothing while the page warms up', () => {
    const m = timed();
    draw(m, Array<number>(30).fill(50));
    expect(m.recent).toEqual([]);
    expect(m.canvas.dataset.frameMs).toBeUndefined();
  });

  it('publishes a typical frame every 15 frames, and the slowest', () => {
    const m = timed();
    draw(m, [...Array<number>(30).fill(50), ...Array<number>(14).fill(10)]);
    expect(m.canvas.dataset.frameMs).toBeUndefined();
    draw(m, [12]);
    expect(m.canvas.dataset.frameMs).toBe('10.00');
    expect(m.canvas.dataset.slowestFrameMs).toBe('12.00');
  });

  // A shared CI runner stalls now and then: a handful of slow frames once
  // tipped a 20 ms map over its 25 ms budget (issue #448).
  it("isn't moved by a few frames the runner stalled", () => {
    const m = timed();
    const steady = Array<number>(55).fill(20);
    draw(m, [...Array<number>(30).fill(0), ...steady, 90, 90, 90, 90, 90]);
    expect(m.canvas.dataset.frameMs).toBe('20.00');
    expect(m.canvas.dataset.slowestFrameMs).toBe('90.00');
  });

  it('still shows a map that draws every frame slowly', () => {
    const m = timed();
    draw(m, [...Array<number>(30).fill(0), ...Array<number>(60).fill(30)]);
    expect(m.canvas.dataset.frameMs).toBe('30.00');
  });

  it('takes the middle of an even count of frames between its two middle ones', () => {
    const m = timed();
    const frames = [...Array<number>(29).fill(10), 12, ...Array<number>(30).fill(14)];
    draw(m, [...Array<number>(30).fill(0), ...frames]);
    expect(m.canvas.dataset.frameMs).toBe('13.00');
  });

  it('keeps only the last 60 frames', () => {
    const m = timed();
    draw(m, [
      ...Array<number>(30).fill(0),
      ...Array<number>(60).fill(40),
      ...Array<number>(60).fill(10),
    ]);
    expect(m.recent).toHaveLength(60);
    expect(m.canvas.dataset.frameMs).toBe('10.00');
  });
});
