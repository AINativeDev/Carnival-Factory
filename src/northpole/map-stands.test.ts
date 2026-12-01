// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { startHarness, type MapHarness } from '../test-support/map-harness';
import { northPoleOptions } from '../test-support/map-fixtures';
import { fingerprint, type CanvasCall } from '../test-support/recording-canvas';
import { layWorld } from './map-plan';
import { isNear } from './map-stands';
import { remembered } from './map-state';
import type { MapOptions } from './map-options';

let map: MapHarness | undefined;
beforeEach(() => vi.spyOn(console, 'error').mockImplementation(() => undefined));
afterEach(() => {
  map?.stop();
  map = undefined;
  remembered.clear();
  vi.restoreAllMocks();
});

/** Every frame from `from` to `to`, `every` milliseconds apart, as one list of calls. */
const frames = (running: MapHarness, from: number, to: number, every: number) => {
  const calls: CanvasCall[] = [];
  for (let t = from; t <= to; t += every) calls.push(...running.step(t));
  return calls;
};

const start = (options: MapOptions, reduced = false) => {
  map = startHarness(options, { width: 900, height: 600, reduced });
  return map;
};

describe('a booth that replaced its construction site', () => {
  it('sparkles from the first frame it is in view until the sparkle is over, as pinned', () => {
    const options = northPoleOptions([], { wereSites: ['jedi4ever'] });
    const running = start({ ...options, focus: { kind: 'booth', id: 'jedi4ever' } });
    expect(fingerprint(frames(running, 10_000, 13_000, 500))).toMatchInlineSnapshot(
      `"36c2182b81471abe (104865 calls)"`,
    );
  });

  it('never sparkles for reduced motion', () => {
    const options = northPoleOptions([], { wereSites: ['jedi4ever'] });
    const running = start({ ...options, focus: { kind: 'booth', id: 'jedi4ever' } }, true);
    const sparkled = fingerprint(frames(running, 10_000, 11_000, 500));
    running.stop();
    const still = start(
      { ...northPoleOptions([]), focus: { kind: 'booth', id: 'jedi4ever' } },
      true,
    );
    expect(sparkled).toBe(fingerprint(frames(still, 10_000, 11_000, 500)));
  });
});

describe('the spot the player is at', () => {
  it('bounces a free spot being claimed, as pinned', () => {
    const running = start(northPoleOptions([]));
    running.controls.jumpTo('booth', 'dancer');
    running.step(0);
    running.controls.claimNextDoor();
    expect(fingerprint(frames(running, 100, 700, 200))).toMatchInlineSnapshot(
      `"ec6643416c0429b3 (52369 calls)"`,
    );
  });

  it('lights the sleigh platform the player stands at, as pinned', () => {
    const options = northPoleOptions([]);
    const platform = layWorld(options, []).spots.find((spot) => spot.kind === 'platform');
    if (!platform) throw new Error('no platform');
    remembered.set('', { ...platform.door });
    const running = start(options, true);
    running.step(0);
    expect(running.canvas.dataset.near).toBe(`platform:${String(platform.id)}`);
    expect(fingerprint(frames(running, 100, 500, 200))).toMatchInlineSnapshot(
      `"5b0aa21555ff8c5d (41679 calls)"`,
    );
  });
});

describe('whether someone is at a spot', () => {
  const world = layWorld(northPoleOptions([]), []);
  const attraction = world.spots.find((spot) => spot.kind === 'attraction');
  const open = world.spots.find((spot) => spot.kind === 'open');
  if (!attraction || !open) throw new Error('no attraction or free spot');
  const nobody = { near: undefined, claiming: undefined, hovered: undefined };

  it('counts the player at a spot or claiming it', () => {
    expect(isNear({ ...nobody, near: open }, open)).toBe(true);
    expect(isNear({ ...nobody, claiming: open }, open)).toBe(true);
    expect(isNear({ ...nobody, near: attraction }, attraction)).toBe(true);
    expect(isNear({ ...nobody, near: attraction }, open)).toBe(false);
    expect(isNear(nobody, attraction)).toBe(false);
  });

  it("counts the pointer over an attraction, so The Factory's snow globe shakes harder, but not over a free spot", () => {
    expect(isNear({ ...nobody, hovered: attraction }, attraction)).toBe(true);
    expect(isNear({ ...nobody, hovered: open }, open)).toBe(false);
    expect(isNear({ ...nobody, hovered: open }, attraction)).toBe(false);
  });
});
