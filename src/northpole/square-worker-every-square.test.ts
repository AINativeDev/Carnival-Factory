import { afterEach, beforeEach, expect, it, vi } from 'vitest';

/**
 * The worker loads every square there is: each booth, attraction and level
 * square, with its real code and no stand-ins. Each loader is code the build
 * writes into square-worker.ts, so a booth that lands on its own (a booth-only
 * pull request runs no full coverage, ADR 0053) is still loaded, and covered, here.
 */
class FakeCanvas {
  getContext() {
    return {};
  }
}

const frame = vi.fn();
let fromFrame: (event: { data: unknown }) => void = () => undefined;

beforeEach(() => {
  frame.mockClear();
  vi.stubGlobal('postMessage', frame);
  vi.stubGlobal('OffscreenCanvas', FakeCanvas);
  vi.stubGlobal('addEventListener', (_type: string, listener: typeof fromFrame) => {
    fromFrame = listener;
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

/** Starts a fresh worker, asks it for the square at `hash`, and gives back its answer. */
async function load(hash: string) {
  vi.resetModules();
  await import('./square-worker');
  const before = frame.mock.calls.length;
  fromFrame({ data: { type: 'load', hash } });
  await vi.waitFor(() => {
    expect(frame.mock.calls.length).toBeGreaterThan(before);
  });
  return frame.mock.calls.at(-1)?.[0] as Record<string, unknown>;
}

/** The hash that loads the square in a folder, from its file's path. */
const hashOf = (path: string) => {
  const [, kind = '', where = ''] = /carnival\/(\w+?)s\/(.+)\/\w+\.ts$/.exec(path) ?? [];
  return `#${kind}/${where.replace('/squares/', '/')}`;
};

// Loading every square's code takes a few seconds alone: room for a busy machine.
it('loads every booth, attraction and level square', async () => {
  const hashes = Object.keys(
    import.meta.glob([
      '../../carnival/booths/*/booth.ts',
      '../../carnival/attractions/*/attraction.ts',
      '../../carnival/levels/*/squares/*/square.ts',
    ]),
  ).map(hashOf);
  expect(hashes).toEqual(
    expect.arrayContaining([
      '#booth/jedi4ever',
      '#attraction/ferris-wheel',
      '#level/jedi4ever/cocoa-hut',
    ]),
  );
  for (const hash of hashes) {
    expect((await load(hash)).type, hash).toBe('ready');
  }
}, 60_000);
