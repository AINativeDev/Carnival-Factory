// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LEVEL_REQUEST_URL } from './northpole/links';
import { openVisitHud, type VisitHudOptions } from './visit-hud';
import { switchFlags } from './test-support/feature-flags';

/** Opens a booth's panel in a fresh page, the way the map does. */
function open(id: string, options: Partial<VisitHudOptions> = {}) {
  document.body.innerHTML = '<div class="map-frame"></div>';
  const frame = document.querySelector<HTMLElement>('.map-frame');
  if (!frame) throw new Error('The test page has no map frame');
  const onClose = vi.fn();
  const onClaim = vi.fn();
  const panel = openVisitHud(frame, {
    kind: 'booth',
    square: { id, name: 'Cocoa', description: 'Warm cups at dusk.' },
    invite: false,
    onClose,
    onClaim,
    ...options,
  });
  return { card: panel.card, onClose, onClaim };
}

const part = (card: HTMLElement, selector: string) => {
  const found = card.querySelector<HTMLElement>(selector);
  if (!found) throw new Error(`The panel has no ${selector}`);
  return found;
};

beforeEach(() => {
  vi.stubGlobal('fetch', () => Promise.resolve({ ok: false } as Response));
});
afterEach(() => {
  vi.unstubAllGlobals();
  document.body.innerHTML = '';
});

describe("a booth's panel's own buttons", () => {
  it("keeps Get a booth for a booth's owner while the levels flag is off", () => {
    const owner = open('ana', { mine: true }).card;
    expect(part(owner, '.visit-want').hidden).toBe(false);
    expect(part(owner, '.visit-next').hidden).toBe(true);
  });

  it('claims the spot next door for someone who came by a shared link', () => {
    const { card, onClaim } = open('bob', { invite: true });
    expect(part(card, '.visit-build').hidden).toBe(true);
    part(card, '.visit-claim').click();
    expect(onClaim).toHaveBeenCalledOnce();
  });

  it('leaves with the Leave button, or with Esc and no other key', () => {
    const { card, onClose } = open('bob');
    part(card, '.visit-close').click();
    expect(onClose).toHaveBeenCalledOnce();

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp' }));
    expect(onClose).toHaveBeenCalledOnce();
    const escape = new KeyboardEvent('keydown', { key: 'Escape', cancelable: true });
    document.dispatchEvent(escape);
    expect(escape.defaultPrevented).toBe(true);
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});

describe("a booth's panel, with participants' levels switched on", () => {
  switchFlags({ levels: true });
  it("offers a booth's owner a level of their own next, instead of a booth", () => {
    const owner = open('ana', { mine: true }).card;
    expect(part(owner, '.visit-want').hidden).toBe(true);
    expect(part(owner, '.visit-next').hidden).toBe(false);
    expect(part(owner, '.visit-next').textContent).toBe('Next: get a level of your own');
    expect(part(owner, '.visit-next a').getAttribute('href')).toBe(LEVEL_REQUEST_URL);
    // Saying it's theirs from the panel itself offers the level too.
    const visitor = open('bob').card;
    expect(part(visitor, '.visit-next').hidden).toBe(true);
    part(visitor, '.visit-mine').click();
    expect(part(visitor, '.visit-want').hidden).toBe(true);
    expect(part(visitor, '.visit-next').hidden).toBe(false);
  });
});

describe("a booth's name, once it stands left of the drawing", () => {
  it('is still filled in when the booth says its name late', async () => {
    document.body.innerHTML = '<div class="map-frame"><canvas></canvas></div>';
    const frame = part(document.body, '.map-frame');
    let ready: () => void = () => undefined;
    const square = {
      id: 'ana',
      name: 'Opening…',
      description: '',
      onReady: (listener: () => void) => (ready = listener),
    };
    openVisitHud(frame, {
      kind: 'booth',
      square,
      invite: false,
      onClose: vi.fn(),
      onClaim: vi.fn(),
    });
    part(frame, 'canvas').dataset.stage = '300,0,800,800';
    await Promise.resolve();
    square.name = 'Cocoa';
    ready();
    expect(part(frame, '.visit-left .visit-title').textContent).toBe('Cocoa');
  });

  it('gives the focus back to the map when the visit ends with the focus on its name', async () => {
    document.body.innerHTML =
      '<div class="map-frame"><canvas class="map-canvas" tabindex="0"></canvas></div>';
    const frame = part(document.body, '.map-frame');
    const square = { id: 'ana', name: 'Cocoa', description: '' };
    const hud = openVisitHud(frame, {
      kind: 'booth',
      square,
      invite: false,
      onClose: vi.fn(),
      onClaim: vi.fn(),
    });
    part(frame, 'canvas').dataset.stage = '300,0,800,800';
    await Promise.resolve();
    part(frame, '.visit-left .visit-title').focus();
    hud.close();
    expect(document.activeElement).toBe(part(frame, 'canvas'));
  });
});
