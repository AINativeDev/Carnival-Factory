/**
 * Draws one frame of a square and writes it as a PNG, so whoever builds a booth
 * can look at it in the factory's sandbox, which has no browser and no image
 * converter (plugins/north-pole/skills/build-a-booth, "See it before you finish").
 *
 *   node scripts/craft/look-at-square.ts <square folder> <out.png> [time] [x,y] [--tap=<ms>,…] [--size=<px>]
 *     plays the square's frames from 0 to `time` milliseconds (1000 if not
 *     given), as the map would, with the pointer over x,y in a 0 to 1 share of
 *     the square when given, tapping there at each `--tap` time, and draws the
 *     last frame `size` pixels across (480 if not given).
 *
 * It needs Node 22.18 or later, as every `node scripts/….ts` command does,
 * since earlier Node runs no TypeScript without a flag.
 */
import { existsSync, writeFileSync } from 'node:fs';
import { registerHooks, type ResolveHookContext, type ResolveFnOutput } from 'node:module';
import { basename, dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import type { NorthPoleSquare } from '../../src/northpole/square.ts';
import { safePath } from '../safe-path.ts';
import { bytesOf, Frame } from './frame.ts';
import { Gradients } from './kept-gradients.ts';
import { liveDrawingOf } from './live-context.ts';
import { encodePng } from './png.ts';
import { replay } from './replay.ts';

/** What the command was asked to draw. */
export interface Look {
  folder: string;
  out: string;
  time: number;
  size: number;
  /** Where the pointer is, as a share of the square across and down. */
  at: [number, number] | undefined;
  /** When the pointer taps, in milliseconds. */
  taps: number[];
}

const USAGE =
  'Usage: node scripts/craft/look-at-square.ts <square folder> <out.png> [time] [x,y] [--tap=<ms>,…] [--size=<px>]';

/** The longest time it plays up to, two minutes, so a frame never takes long to reach. */
const LONGEST = 120_000;

/** Reads the command's arguments, or throws with how to call it. */
export function lookOf(args: readonly string[]): Look {
  const option = (name: string) => args.find((arg) => arg.startsWith(`--${name}=`));
  const [sized, tapped] = [option('size'), option('tap')];
  const given = args.filter((arg) => arg !== sized && arg !== tapped);
  const [folder, out] = given;
  const time = Number(given.at(2) ?? '1000');
  const at = given.at(3);
  const size = Number(sized?.slice('--size='.length) ?? 480);
  const point = at?.split(',').map(Number);
  const taps = tapped?.slice('--tap='.length).split(',').map(Number) ?? [];
  const within = (value: number, top: number) => value >= 0 && value <= top;
  if (
    !folder ||
    !out ||
    !within(time, LONGEST) ||
    !Number.isInteger(size) ||
    size < 8 ||
    size > 2000 ||
    (point && (point.length !== 2 || point.some((share) => !within(share, 1)))) ||
    (taps.length > 0 && !point) ||
    taps.some((tap) => !within(tap, time))
  )
    throw new Error(USAGE);
  return { folder, out, time, size, at: point as [number, number] | undefined, taps };
}

/** The file each kind of square keeps its drawing in, by the folder its own folder is in. */
const DRAWINGS: Partial<Record<string, string>> = {
  booths: 'booth.ts',
  attractions: 'attraction.ts',
  squares: 'square.ts',
};

/**
 * The file a square's folder keeps its drawing in. It goes by the kind of
 * square, since a square may have other files of those names, such as an
 * attraction's own `booth.ts`.
 */
export function squareFile(folder: string): string {
  const name = DRAWINGS[basename(dirname(resolve(folder)))];
  const file = name && join(folder, name);
  if (!file || !existsSync(file))
    throw new Error(`${folder} is not a booth's, an attraction's or a level square's folder.`);
  return file;
}

/** How long a frame on the map lasts, at sixty a second. */
const FRAME = 1000 / 60;

/**
 * The frames' times from 0 up to `time`, the last at `time` itself, so a
 * square that remembers its last frame, a game's steps or a tap's time has
 * the history it would have on the map.
 */
export const framesUpTo = (time: number) =>
  Array.from({ length: Math.ceil(time / FRAME) + 1 }, (_, at) => Math.min(at * FRAME, time));

/** The pointer on the frame at `time`, after the frame at `before`: over x,y, and down with the taps between. */
export function pointerOf(look: Look, before: number, time: number) {
  if (!look.at) return undefined;
  const presses = look.taps.filter((tap) => tap > before && tap <= time).length;
  return { x: look.at[0] * look.size, y: look.at[1] * look.size, down: presses > 0, presses };
}

/**
 * The last frame of a square as a PNG: every frame up to it drawn, then the
 * last played onto pixels. The square's gradients carry from frame to frame,
 * so one it made once still paints.
 */
export function pictureOf(square: NorthPoleSquare, look: Look): Buffer {
  let before = -1;
  let calls: ReturnType<typeof liveDrawingOf> = [];
  const gradients = new Gradients();
  for (const time of framesUpTo(look.time)) {
    const pointer = pointerOf(look, before, time);
    calls = liveDrawingOf((ctx) => {
      square.draw(ctx, look.size, time, pointer);
    }, gradients);
    before = time;
  }
  const frame = new Frame(look.size, look.size);
  replay(calls, frame);
  return encodePng(look.size, look.size, bytesOf(frame));
}

/**
 * Finds a square's own imports, which leave off `.ts` as the page's build
 * allows, when Node runs it directly.
 */
export function withTypeScript(
  specifier: string,
  context: ResolveHookContext,
  next: (specifier: string, context?: ResolveHookContext) => ResolveFnOutput,
): ResolveFnOutput {
  try {
    return next(specifier, context);
  } catch (error) {
    if (!specifier.startsWith('.') || specifier.endsWith('.ts')) throw error;
    return next(`${specifier}.ts`, context);
  }
}

/* v8 ignore start -- the command-line entry point */
if (process.argv[1]?.endsWith('look-at-square.ts')) {
  const look = lookOf(process.argv.slice(2));
  registerHooks({ resolve: withTypeScript });
  const file = pathToFileURL(squareFile(safePath(look.folder))).href;
  const square = ((await import(file)) as { default: NorthPoleSquare }).default;
  writeFileSync(safePath(look.out), pictureOf(square, look));
  console.log(`Wrote ${look.out}: ${square.id} at ${String(look.time)} ms.`);
}
/* v8 ignore stop */
