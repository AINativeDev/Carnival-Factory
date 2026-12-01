// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { worldToScreen } from './camera-view';
import { globeAt, globeFraming, ROOM } from './map-globe';
import type { MapRun } from './map-state';
import { makeTag, showTag } from './map-tag';
import { onPointerMove } from './map-touch';
import type { NorthPoleSquare } from './square';
import { globeOn } from './tower';
import type { Spot } from './world';

const factory = {
  kind: 'attraction',
  id: 'the-factory',
  x: 6,
  y: 2,
  w: 3,
  h: 3,
  door: { x: 9, y: 3 },
} as Spot;
const wheel = { ...factory, id: 'ferris-wheel', x: 1 } as Spot;
const squares = {
  attraction: new Map([
    ['the-factory', { id: 'the-factory', name: 'The Factory', stall: { landmark: 'tower' } }],
    ['ferris-wheel', { id: 'ferris-wheel', name: 'Wheel', stall: { landmark: 'big-wheel' } }],
  ] as [string, NorthPoleSquare][]),
  booth: new Map(),
};

/** Just enough of a running map for its camera, its tag and the mouse over the globe. */
function running(): MapRun {
  const frame = document.createElement('div');
  const canvas = document.createElement('canvas');
  canvas.getBoundingClientRect = () => ({ left: 0, top: 0, width: 800, height: 600 }) as DOMRect;
  return {
    frame,
    canvas,
    tag: makeTag(frame),
    world: { things: [], spots: [factory, wheel] },
    squares,
    targets: [],
    fingers: new Map(),
    camera: { x: 0, y: 0 },
    zoom: 1,
    selected: undefined,
    near: undefined,
    hovered: undefined,
    visiting: undefined,
    overGlobe: undefined,
  } as unknown as MapRun;
}

describe('framing The Factory under its globe', () => {
  it('leaves the camera be unless The Factory is what the call to action invites into', () => {
    const m = running();
    expect(globeFraming(m, 1, 800)).toBe(Infinity);
    m.near = wheel;
    expect(globeFraming(m, 1, 800)).toBe(Infinity);
  });

  it('looks high enough at The Factory for the prompt over its globe, at any zoom', () => {
    const m = running();
    m.selected = factory;
    const globe = globeOn(factory);
    expect(globeFraming(m, 1, 800)).toBeCloseTo(globe.y - globe.r - ROOM.world - ROOM.screen + 400);
    expect(globeFraming(m, 2, 800)).toBeCloseTo(
      globe.y - globe.r - ROOM.world - ROOM.screen / 2 + 200,
    );
    // Picked or only near, it's the same.
    m.selected = undefined;
    m.near = factory;
    expect(globeFraming(m, 1, 800)).toBeCloseTo(globe.y - globe.r - ROOM.world - ROOM.screen + 400);
  });
});

describe('the "Shake me" tag', () => {
  const overGlobe = (m: MapRun) => {
    const globe = globeOn(factory);
    const at = worldToScreen(globe, 800, 600, { x: 0, y: 0 }, 1);
    onPointerMove(
      m,
      new PointerEvent('pointermove', { clientX: at.x, clientY: at.y, pointerType: 'mouse' }),
    );
  };

  it('finds the globe under the mouse, and none off it', () => {
    const globe = globeOn(factory);
    expect(globeAt(running(), globe)).toEqual(globe);
    expect(globeAt(running(), { x: globe.x, y: globe.y + 200 })).toBeUndefined();
  });

  it("shows over the globe instead of The Factory's tag, above the glass", () => {
    const m = running();
    overGlobe(m);
    expect(m.overGlobe).toEqual(globeOn(factory));
    expect(m.hovered).toBeUndefined();
    m.tagged = factory;
    showTag(m, 1, { x: 0, y: 0 });
    const tag = m.tag.element;
    expect(tag.classList.contains('shown')).toBe(true);
    expect(tag.dataset.spot).toBe('globe');
    expect(tag.textContent.trim()).toBe('Shake me');
    expect(m.tagged).toBeUndefined();
    expect(tag.style.transform).toMatch(/^translate\(\d+px, \d+px\)$/);
  });

  it('goes once the mouse moves off the globe, and never shows inside a square', () => {
    const m = running();
    overGlobe(m);
    onPointerMove(
      m,
      new PointerEvent('pointermove', { clientX: 5, clientY: 5, pointerType: 'mouse' }),
    );
    expect(m.overGlobe).toBeUndefined();
    overGlobe(m);
    m.visiting = factory;
    showTag(m, 1, { x: 0, y: 0 });
    expect(m.tag.element.dataset.spot).not.toBe('globe');
    overGlobe(m);
    expect(m.overGlobe).toBeUndefined();
  });
});
