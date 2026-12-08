/**
 * Draws one frame of a square and writes it as a PNG, so whoever builds a booth
 * can look at it in the factory's sandbox, which has no browser and no image
 * converter (plugins/north-pole/skills/build-a-booth, "See it before you finish").
 *
 *   node scripts/craft/look-at-square.ts <square folder> <out.png> [time] [x,y] [--size=<px>]
 *     draws the square at `time` milliseconds (1000 if not given), with the
 *     pointer at x,y in a 0 to 1 share of the square and one tap there when given,
 *     `size` pixels across (480 if not given).
 */
import { existsSync, writeFileSync } from 'node:fs';
import { registerHooks, type ResolveHookContext, type ResolveFnOutput } from 'node:module';
import { basename, dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import type { NorthPoleSquare } from '../../src/northpole/square.ts';
import { drawingOf } from '../../src/test-support/recording-canvas.ts';
import { safePath } from '../safe-path.ts';
import { bytesOf, Frame } from './frame.ts';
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
}

const USAGE =
  'Usage: node scripts/craft/look-at-square.ts <square folder> <out.png> [time] [x,y] [--size=<px>]';

/** Reads the command's arguments, or throws with how to call it. */
export function lookOf(args: readonly string[]): Look {
  const sized = args.find((arg) => arg.startsWith('--size='));
  const given = args.filter((arg) => arg !== sized);
  const [folder, out] = given;
  const time = given.at(2) ?? '1000';
  const at = given.at(3);
  const size = Number(sized?.slice('--size='.length) ?? 480);
  const point = at?.split(',').map(Number);
  if (
    !folder ||
    !out ||
    !Number.isFinite(Number(time)) ||
    !Number.isInteger(size) ||
    size < 8 ||
    size > 2000 ||
    (point && (point.length !== 2 || point.some((share) => !(share >= 0 && share <= 1))))
  )
    throw new Error(USAGE);
  return { folder, out, time: Number(time), size, at: point as [number, number] | undefined };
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

/** One frame of a square as a PNG: its drawing recorded, then played onto pixels. */
export function pictureOf(square: NorthPoleSquare, look: Look): Buffer {
  const pointer = look.at && {
    x: look.at[0] * look.size,
    y: look.at[1] * look.size,
    down: true,
    presses: 1,
  };
  const calls = drawingOf((ctx) => {
    square.draw(ctx, look.size, look.time, pointer);
  });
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
