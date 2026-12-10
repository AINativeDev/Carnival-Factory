/**
 * Each scene of the year, put together from its parts: the field for the
 * harvest, the bundles, the decorating and spring; the hut for Holy Evening;
 * the garden after the holidays. The didukh is the hero of every one, and
 * leans a little towards the pointer.
 */
import { glow, type Point } from '../../../src/northpole/diorama';
import { theme } from '../../../src/northpole/theme';
import { didukh, type Sheaf } from './didukh';
import { bigSheaf, field, sowing, springField } from './field';
import { birds, fence, grain } from './garden';
import { CORNER, firstStar, innerGlow, room, spirits, table } from './hut';
import { BUNDLES, DECORATIONS, SPRING_MS, type Story } from './story';
import { snowfall } from './touches';

const { colors } = theme;

/** How far the didukh leans: towards the pointer, or swaying gently on its own. */
export function leanFor(pointer: Point | undefined, time: number): number {
  if (!pointer) return Math.sin(time / 1600) * 0.6;
  return Math.max(-2, Math.min(2, (pointer.x - 50) / 10));
}

/** The sheaf as the story has made it so far. */
export function sheafFor(story: Story, time: number, lean: number): Sheaf {
  const newest = story.count > 0 ? time - story.lastAt : null;
  const sheaf: Sheaf = {
    bundles: BUNDLES,
    standing: 1,
    decorations: DECORATIONS,
    newest: null,
    inner: 0,
    lean,
  };
  switch (story.stage) {
    case 'bundles':
      return { ...sheaf, bundles: story.count, standing: 0, decorations: 0, newest };
    case 'decorate':
      return {
        ...sheaf,
        standing: Math.min(1, (time - story.since) / 600),
        decorations: story.count,
        newest,
      };
    case 'evening':
      return { ...sheaf, inner: innerGlow(story.starAt === null ? null : time - story.starAt) };
    default:
      return { ...sheaf, inner: 0.35 };
  }
}

/** The harvest: the ripe field swaying, with a slow warm glow round the last sheaf still standing. */
function harvest(ctx: CanvasRenderingContext2D, time: number, pointer: Point | undefined) {
  const ripe = { height: 1, ripe: 1, cut: false };
  field(ctx, ripe, time, pointer);
  glow(ctx, 50, 52, 16, 0.6 + 0.3 * Math.sin(time / 700));
  bigSheaf(ctx, ripe, true, time, pointer);
}

/** Tying and decorating: the didukh on the stubble, the harvest's small warm light above it. */
function making(
  ctx: CanvasRenderingContext2D,
  story: Story,
  time: number,
  pointer: Point | undefined,
) {
  field(ctx, { height: 0.7, ripe: 1, cut: true }, time, pointer);
  glow(ctx, 50, 40, 22, 0.5);
  glow(ctx, 50, 12, 7, 0.7 + 0.2 * Math.sin(time / 900));
  didukh(ctx, 50, 78, 1.25, sheafFor(story, time, leanFor(pointer, time)), time);
}

/** Holy Evening in the hut. */
function evening(
  ctx: CanvasRenderingContext2D,
  story: Story,
  time: number,
  pointer: Point | undefined,
) {
  room(ctx, time);
  const since = story.starAt === null ? null : time - story.starAt;
  firstStar(ctx, since);
  didukh(ctx, CORNER.x, CORNER.y, 0.85, sheafFor(story, time, leanFor(pointer, time)), time);
  spirits(ctx, since, time);
  table(ctx, time, pointer);
}

/** The snowy garden, the didukh capped with snow, and the birds at its grain. */
function garden(
  ctx: CanvasRenderingContext2D,
  story: Story,
  time: number,
  pointer: Point | undefined,
) {
  fence(ctx);
  grain(ctx);
  didukh(ctx, 50, 77, 1.15, sheafFor(story, time, leanFor(pointer, time) * 0.3), time);
  ctx.fillStyle = colors.snowLit;
  ctx.beginPath();
  ctx.ellipse(50, 22.5, 3, 1.3, 0, 0, Math.PI * 2);
  ctx.fill();
  birds(ctx, story.count, story.count > 0 ? time - story.lastAt : null, time, pointer);
  snowfall(ctx, time);
}

/** Spring: the grain falls into the soil, sprouts and ripens. */
function spring(
  ctx: CanvasRenderingContext2D,
  story: Story,
  time: number,
  pointer: Point | undefined,
) {
  const p = Math.min(1, (time - story.since) / SPRING_MS);
  const growing = springField(p);
  field(ctx, growing, time, pointer);
  glow(ctx, 50, 48, 24, 0.4 + growing.ripe * 0.5);
  bigSheaf(ctx, growing, false, time, pointer);
  sowing(ctx, p);
}

/** Whether a scene stands on the diorama's own sky and slab, rather than inside the hut. */
export const outdoors = (story: Story) => story.stage !== 'evening';

/** Paints the scene the story is in, in the drawing's 0 to 100 units. */
export function paintScene(
  ctx: CanvasRenderingContext2D,
  story: Story,
  time: number,
  pointer: Point | undefined,
) {
  switch (story.stage) {
    case 'harvest':
      harvest(ctx, time, pointer);
      return;
    case 'bundles':
    case 'decorate':
      making(ctx, story, time, pointer);
      return;
    case 'evening':
      evening(ctx, story, time, pointer);
      return;
    case 'garden':
      garden(ctx, story, time, pointer);
      return;
    case 'spring':
      spring(ctx, story, time, pointer);
      return;
  }
}
