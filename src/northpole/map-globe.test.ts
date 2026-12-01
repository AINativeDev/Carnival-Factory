// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';
import { worldToScreen } from './camera-view';
import { PLAY } from './globe-play';
import { globeBoxes, globeUnder, shakeGlobe, showGlobe } from './map-globe';
import { onClick } from './map-input';
import type { MapRun } from './map-state';
import { onPointerMove } from './map-touch';
import type { NorthPoleSquare } from './square';
import { globeOn } from './tower';
import type { Spot } from './world';

const factory: Spot = {
  kind: 'attraction',
  id: 'the-factory',
  x: 6,
  y: 2,
  w: 3,
  h: 3,
  door: { x: 9, y: 3 },
} as Spot;
const tower = {
  id: 'the-factory',
  name: 'The Factory',
  stall: { landmark: 'tower', letters: 'TESSL' },
};
const wheel = { id: 'ferris-wheel', name: 'Wheel', stall: { landmark: 'big-wheel' } };
const size = { width: 800, height: 600 };

/** Just enough of a running map for a click on the globe. */
function running(square: object = tower) {
  const sound = { click: vi.fn(), burst: vi.fn() };
  const canvas = document.createElement('canvas');
  canvas.getBoundingClientRect = () => ({ left: 0, top: 0, ...size }) as DOMRect;
  return {
    options: { onOpen: vi.fn(), sound },
    canvas,
    pointer: { tapped: () => true },
    visiting: undefined,
    camera: { x: 0, y: 0 },
    zoom: 1,
    last: 1_000,
    world: { things: [], spots: [factory] },
    squares: {
      attraction: new Map([[factory.id ?? '', square as NorthPoleSquare]]),
      booth: new Map(),
    },
    fingers: new Map(),
    targets: [],
    globe: { clicks: [], burst: undefined },
    hovered: undefined,
  } as unknown as MapRun;
}

/** The fake sound a running map was given. */
const soundOf = (m: MapRun) =>
  (
    m.options as unknown as {
      sound: { click: ReturnType<typeof vi.fn>; burst: ReturnType<typeof vi.fn> };
    }
  ).sound;

/** Where the globe's middle is on the screen. */
function onGlobe() {
  const globe = globeOn(factory);
  const at = worldToScreen(globe, size.width, size.height, { x: 0, y: 0 }, 1);
  return { clientX: at.x, clientY: at.y };
}

describe('the snow globe on the map', () => {
  it('is under a point on its glass, a little round it, and nowhere else', () => {
    const globe = globeOn(factory);
    const m = running();
    expect(globeUnder(m, globe)).toBe(true);
    expect(globeUnder(m, { x: globe.x + globe.r, y: globe.y })).toBe(true);
    expect(globeUnder(m, { x: globe.x + globe.r + 1, y: globe.y })).toBe(false);
    expect(globeUnder(m, { x: globe.x, y: globe.y + globe.r + 1 })).toBe(false);
    expect(globe.r).toBe(40);
    // Only a tower has one.
    expect(globeUnder(running(wheel), globe)).toBe(false);
    const booth = running();
    booth.world.spots = [{ ...factory, kind: 'booth' }];
    expect(globeUnder(booth, globe)).toBe(false);
    // An attraction whose square hasn't loaded has none either.
    const missing = running();
    missing.world.spots = [{ ...factory, id: 'not-here' }];
    expect(globeUnder(missing, globe)).toBe(false);
    // Off to the side of a globe that isn't at the world's middle, it's off the glass.
    expect(globe.x).not.toBe(0);
    expect(globeUnder(m, { x: -globe.x, y: globe.y })).toBe(false);
  });

  it('shakes when clicked, instead of going inside, and clinks if the sound is on', () => {
    const m = running();
    const onOpen = vi.fn();
    m.options.onOpen = onOpen;
    onClick(m, new MouseEvent('click', onGlobe()));
    expect(onOpen).not.toHaveBeenCalled();
    expect(m.globe.clicks).toEqual([1_000]);
    expect(soundOf(m).click).toHaveBeenCalledWith(0);
    expect(m.canvas.dataset.globe).toBe('wound-1');
  });

  it('bursts on the fifth quick click', () => {
    const m = running();
    for (let n = 0; n < 4; n++) {
      m.last = 1_000 + n * 100;
      shakeGlobe(m);
    }
    expect(soundOf(m).click).toHaveBeenLastCalledWith(3);
    m.last = 1_500;
    shakeGlobe(m);
    expect(soundOf(m).burst).toHaveBeenCalledTimes(1);
    expect(m.globe).toEqual({ clicks: [], burst: 1_500 });
    expect(m.canvas.dataset.globe).toBe('burst');
    showGlobe(m, 1_500 + PLAY.burst);
    expect(m.canvas.dataset.globe).toBe('still');
  });

  it('bursts silently with no sound to play, and only writes its state when it changes', () => {
    const m = running();
    Reflect.deleteProperty(m.options, 'sound');
    for (let n = 0; n < 5; n++) shakeGlobe(m);
    expect(m.globe.burst).toBe(1_000);
    let writes = 0;
    const dataset = new Proxy<Record<string, string>>(
      {},
      {
        set: (target, key: string, value: string) => {
          writes++;
          target[key] = value;
          return true;
        },
      },
    );
    const quiet = { ...m, canvas: { dataset } } as unknown as MapRun;
    showGlobe(quiet, 1_000);
    showGlobe(quiet, 1_100);
    expect(writes).toBe(1);
  });

  it('counts a click before the first frame from the start of time, with no sound to play', () => {
    const m = running();
    m.last = undefined;
    Reflect.deleteProperty(m.options, 'sound');
    shakeGlobe(m);
    expect(m.globe.clicks).toEqual([0]);
  });

  it('hides the tag for The Factory over the globe, with a hand for the click', () => {
    const m = running();
    onPointerMove(m, new PointerEvent('pointermove', { ...onGlobe(), pointerType: 'mouse' }));
    expect(m.hovered).toBeUndefined();
    expect(m.canvas.style.cursor).toBe('pointer');
  });

  it('says where the globe is on the screen, for the call to action to keep clear of', () => {
    const globe = globeOn(factory);
    const at = worldToScreen(globe, size.width, size.height, { x: 10, y: 20 }, 2);
    expect(globeBoxes(running(), size.width, size.height, { x: 10, y: 20 }, 2)).toEqual([
      { x: at.x - 80, y: at.y - 80, w: 160, h: 160 },
    ]);
    expect(globeBoxes(running(wheel), size.width, size.height, { x: 0, y: 0 }, 1)).toEqual([]);
  });
});
