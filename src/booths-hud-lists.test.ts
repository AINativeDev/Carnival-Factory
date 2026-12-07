// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { startLists } from './booths-hud-lists';
import { BOOTHS_PANEL, type HudEntry } from './booths-hud-markup';
import { the } from './dom';
import type { MapControls, SquareKind } from './northpole/map';
import { stopPanels, openPanel, square } from './test-support/booths-panel';

/** A booth the build knows the date of (vite.config.ts), so it's Recently added. */
const DATED = 'hamzaoza';

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers();
});
afterEach(() => {
  stopPanels();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const summaries = (panel: HTMLElement) =>
  [...panel.querySelectorAll('.hud-section > summary')].map((summary) => summary.textContent);

describe("the Booths panel's lists", () => {
  it('head each section with how many it holds', () => {
    const { panel, map } = openPanel({ booths: [square('ana', 'Cocoa'), square(DATED)] });
    expect(summaries(panel)).toContain('Recently added (1)');
    expect(summaries(panel)).toContain('Attractions (1)');
    expect(summaries(panel)).toContain('All booths (2)');
    map.near = [
      { kind: 'booth', id: 'ana' },
      { kind: 'attraction', id: 'ferris-wheel' },
    ];
    vi.advanceTimersByTime(1000);
    expect(summaries(panel)).toContain('Near you (2)');
  });

  it('ask the map for the five nearest, and list only squares of the kind it names', () => {
    const { map, names } = openPanel();
    const nearest = vi.spyOn(map, 'nearest');
    map.near = [
      { kind: 'attraction', id: 'bob' },
      { kind: 'booth', id: 'ana' },
    ];
    vi.advanceTimersByTime(999);
    expect(nearest).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(nearest).toHaveBeenCalledWith(5);
    expect(names('.hud-near')).toEqual(['Cocoa']);
  });

  it('show All booths twenty at a time, with no More when twenty is all', () => {
    const twenty = Array.from({ length: 20 }, (_, n) => square(`b${String(n).padStart(2, '0')}`));
    const { panel, names } = openPanel({ booths: twenty });
    expect(names('.hud-all')).toHaveLength(20);
    expect(panel.querySelector<HTMLElement>('.hud-more')?.hidden).toBe(true);
  });

  it('count the search results in their heading', () => {
    const { panel } = openPanel();
    const input = panel.querySelector<HTMLInputElement>('.hud-search-input');
    if (!input) throw new Error('No search box');
    input.value = 'b';
    input.dispatchEvent(new Event('input'));
    expect(panel.querySelector('.hud-results-title')?.textContent).toBe('Results (1)');
  });
});

/** The lists alone, over a map whose nearest squares a test sets, each item just its name. */
function lists(near: { kind: SquareKind; id: string }[] = []) {
  document.body.innerHTML = BOOTHS_PANEL;
  const panel = the(document, '.hud-booths', HTMLElement);
  const entries: HudEntry[] = ['ana', 'bob', 'abooth:b'].map((id) => ({
    kind: 'booth',
    id,
    name: id,
    square: square(id),
  }));
  const map = { near, nearest: () => map.near };
  const item = (entry: HudEntry) => {
    const li = document.createElement('li');
    li.textContent = entry.name;
    return li;
  };
  const running = startLists({
    panel,
    map: map as unknown as MapControls,
    entries,
    added: {},
    item,
  });
  const shown = (selector: string) =>
    [...panel.querySelectorAll(`${selector} li`)].map((li) => li.textContent);
  const type = (text: string) => {
    const input = the(panel, '.hud-search-input', HTMLInputElement);
    input.value = text;
    input.dispatchEvent(new Event('input'));
  };
  return { panel, map, entries, running, shown, type };
}

describe('Near you', () => {
  it('lists the squares near the player as soon as the panel opens', () => {
    const { running, shown } = lists([{ kind: 'booth', id: 'ana' }]);
    expect(shown('.hud-near')).toEqual(['ana']);
    running.stop();
  });

  it('counts nothing near in its heading when nothing is near as the panel opens', () => {
    const { panel, running } = lists();
    expect(the(panel, '.hud-section[data-section="near"] > summary', HTMLElement).textContent).toBe(
      'Near you (0)',
    );
    running.stop();
  });

  it('follows the player from one square to the next', () => {
    const { map, running, shown } = lists([{ kind: 'booth', id: 'ana' }]);
    map.near = [{ kind: 'booth', id: 'bob' }];
    vi.advanceTimersByTime(1000);
    expect(shown('.hud-near')).toEqual(['bob']);
    running.stop();
  });

  it('never takes two squares near for one whose id runs them together', () => {
    const { map, running, shown } = lists([
      { kind: 'booth', id: 'a' },
      { kind: 'booth', id: 'b' },
    ]);
    map.near = [{ kind: 'booth', id: 'abooth:b' }];
    vi.advanceTimersByTime(1000);
    expect(shown('.hud-near')).toEqual(['abooth:b']);
    running.stop();
  });
});

describe('the search', () => {
  it('has found nothing before anything is typed, or once the box is cleared', () => {
    const { running, type } = lists();
    expect(running.found()).toEqual([]);
    type('bob');
    expect(running.found().map((entry) => entry.id)).toEqual(['bob']);
    type('');
    expect(running.found()).toEqual([]);
    running.stop();
  });

  it('searches again by the names known now', () => {
    const { entries, running, shown, type } = lists();
    type('cocoa');
    expect(shown('.hud-found')).toEqual([]);
    for (const entry of entries) if (entry.id === 'ana') entry.name = 'Cocoa';
    running.relist();
    expect(shown('.hud-found')).toEqual(['Cocoa']);
    running.stop();
  });
});
