// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { startHarness, type MapHarness } from '../test-support/map-harness';
import { levelOptions, type Told } from '../test-support/map-fixtures';

let map: MapHarness | undefined;
afterEach(() => {
  map?.stop();
  map = undefined;
  vi.restoreAllMocks();
});

describe('stopping a map', () => {
  it('draws no more frames and takes what it put on the page with it, even from inside a square', () => {
    const told: Told = [];
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    map = startHarness(levelOptions(told));
    const { controls, frame, step, tag } = map;
    step(0);
    controls.visit('attraction', 'skates');
    expect(frame.dataset.visiting).toBe('attraction:skates');
    expect(tag()).not.toBeNull();
    controls.stop();
    expect(step(16)).toEqual([]);
    expect(tag()).toBeNull();
    expect(frame.dataset.visiting).toBeUndefined();
  });

  it('lets go of every listener it put on its canvas', () => {
    const add = vi.spyOn(HTMLCanvasElement.prototype, 'addEventListener');
    const remove = vi.spyOn(HTMLCanvasElement.prototype, 'removeEventListener');
    map = startHarness(levelOptions([]));
    map.controls.stop();
    const added = add.mock.calls.map(([name, listener]) => [name, listener]);
    const removed = remove.mock.calls.map(([name, listener]) => [name, listener]);
    expect(added.length).toBeGreaterThan(0);
    expect(removed).toEqual(expect.arrayContaining(added));
  });
});
