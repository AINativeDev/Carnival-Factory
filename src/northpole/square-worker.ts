/**
 * Runs one booth or attraction on a thread of its own, inside its sandboxed
 * frame. The frame watches it and stops it if it hangs, so a square stuck in
 * a loop can't freeze any other square. It has no DOM at all: it draws onto an
 * OffscreenCanvas and sends each frame to the frame as a bitmap.
 */
import { readAsk } from './square-ask';
import { readDrawRequest, readFrameAddress, readStall } from './frame-protocol';
import type { NorthPoleSquare } from './square';

type Loader = () => Promise<NorthPoleSquare | undefined>;

// Not eager: each square is its own chunk, loaded only by its own worker.
const booths = import.meta.glob<NorthPoleSquare | undefined>('../../carnival/booths/*/booth.ts', {
  import: 'default',
});
const attractions = import.meta.glob<NorthPoleSquare | undefined>(
  '../../carnival/attractions/*/attraction.ts',
  { import: 'default' },
);
const levelSquares = import.meta.glob<NorthPoleSquare | undefined>(
  '../../carnival/levels/*/squares/*/square.ts',
  { import: 'default' },
);

// A worker's postMessage, which the DOM types don't describe.
const send = (message: object, transfer: Transferable[] = []) =>
  (postMessage as (message: unknown, transfer: Transferable[]) => void)(message, transfer);

/**
 * The loader a table of squares holds for one file, or none. The name comes
 * from a message, so only what the table itself holds counts, and only a
 * function: never something every object inherits, such as `constructor`,
 * which calling would run instead of a square. The address is checked before
 * it gets here (readFrameAddress), and this holds without that.
 */
export function ownLoader(table: Record<string, Loader>, file: string): Loader | undefined {
  if (!Object.hasOwn(table, file)) return undefined;
  const loader: unknown = table[file];
  return typeof loader === 'function' ? (loader as Loader) : undefined;
}

async function load(hash: string): Promise<NorthPoleSquare> {
  const address = readFrameAddress(hash);
  if (!address) throw new Error(`Not a square: ${hash}`);
  const loader =
    address.kind === 'booth'
      ? ownLoader(booths, `../../carnival/booths/${address.id}/booth.ts`)
      : address.kind === 'level'
        ? ownLoader(
            levelSquares,
            `../../carnival/levels/${address.level}/squares/${address.id}/square.ts`,
          )
        : ownLoader(attractions, `../../carnival/attractions/${address.id}/attraction.ts`);
  if (!loader) throw new Error(`No ${address.kind} called ${address.id}`);
  const square = await loader();
  if (!square || square.id !== address.id || typeof square.draw !== 'function') {
    throw new Error(`The ${address.kind} ${address.id} doesn't export its NorthPoleSquare`);
  }
  return square;
}

let square: NorthPoleSquare | undefined;
let canvas: OffscreenCanvas | undefined;

// deepcode ignore InsufficientPostmessageValidation: a dedicated worker hears only the frame that started it, and its messages have no origin to check; each is read with readDrawRequest or as a load.
addEventListener('message', (event: MessageEvent) => {
  const data = event.data as { type?: unknown; hash?: unknown };
  if (data?.type === 'load' && typeof data.hash === 'string' && !square) {
    load(data.hash).then(
      (loaded) => {
        square = loaded;
        // Only the checked fields, so nothing the square hangs on its option is sent.
        const stall = readStall(loaded.stall);
        send({ type: 'ready', name: loaded.name, description: loaded.description, stall });
      },
      (error) => send({ type: 'error', message: String(error) }),
    );
    return;
  }
  const request = readDrawRequest(event.data);
  if (!request || !square) return;
  const { size, time, pointer, keys } = request;
  // A fresh size resets the canvas: its pixels, transform, clip and styles.
  if (!canvas || canvas.width !== size) canvas = new OffscreenCanvas(size, size);
  else canvas.width = size;
  const ctx = canvas.getContext('2d') as unknown as CanvasRenderingContext2D;
  const start = performance.now();
  let ask: unknown;
  try {
    square.draw(ctx, size, time, pointer, keys);
    ask = square.ask?.();
  } catch (error) {
    send({ type: 'error', message: String(error) });
    return;
  }
  const drawMs = performance.now() - start;
  const bitmap = canvas.transferToImageBitmap();
  send({ type: 'frame', bitmap, drawMs, ...readAsk(ask) }, [bitmap]);
});

// The worker's script has arrived and run: the frame starts timing from here.
send({ type: 'started' });
