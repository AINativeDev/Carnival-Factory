/**
 * The words on the booth: the wagon's hanging sign with its name and motto,
 * and the card at the foot of the scene, which tells a summoned artifact's
 * name and origin story, how to summon one at rest, how full the collection
 * is and, once it is complete, how to begin again. Its text is the booth's
 * own, drawn with `fillText`.
 */
import { canvasFont, signFont, theme } from '../../../src/northpole/theme';
import { ARTIFACTS } from './artifacts';
import { type Ctx, disc, lettering, line, panel, sparkle } from './brushes';
import type { Game, Showing } from './game';

const { colors } = theme;

/** The hanging sign over the roof: the booth's name in gold, its motto beneath, stars drifting slowly round it. */
export function sign(ctx: Ctx, time: number) {
  line(ctx, { x: 34, y: 15 }, { x: 36, y: 25 }, colors.cocoa, 0.8);
  line(ctx, { x: 66, y: 15 }, { x: 64, y: 30 }, colors.cocoa, 0.8);
  panel(ctx, 12, 3, 76, 13.5, colors.night, 0.94);
  ctx.strokeStyle = colors.gold;
  ctx.lineWidth = 0.5;
  ctx.beginPath();
  ctx.roundRect(12.8, 3.8, 74.4, 11.9, 2.5);
  ctx.stroke();
  lettering(
    ctx,
    'Kannaka Artifact Exchange',
    { x: 50, y: 8.4 },
    0.2,
    signFont('serif', 30),
    colors.gold,
    68,
  );
  lettering(
    ctx,
    'Treasures from Other Realities',
    { x: 50, y: 13 },
    0.2,
    signFont('serif', 16, false, true),
    colors.mint,
    60,
  );
  for (const k of [0, 1]) {
    const twinkle = 0.6 + 0.4 * Math.sin(time / 1_200 + k * 2);
    sparkle(ctx, k ? 84 : 16, 9.6, 1.6, colors.violet, twinkle);
  }
}

/** How many artifacts are found, as little gems along the card's top edge. */
function collection(ctx: Ctx, game: Game) {
  ARTIFACTS.forEach((_, n) => {
    const x = 50 - 16.5 + n * 3;
    const found = game.found.includes(n);
    disc(ctx, x, 82.2, found ? 1 : 0.7, found ? colors.mint : colors.muted, found ? 1 : 0.45);
  });
}

/** The card's words when an artifact is showing: its name, and its story, or how to summon one in the demo. */
function story(ctx: Ctx, shown: Showing) {
  const one = ARTIFACTS.at(shown.index);
  if (!one) return;
  lettering(ctx, one.name, { x: 50, y: 87 }, 0.2, canvasFont('body', 'bold'), colors.gold, 84);
  if (shown.demo) {
    lettering(
      ctx,
      'Tap the crystal to summon an artifact',
      { x: 50, y: 92.6 },
      0.2,
      canvasFont('body', 'bold'),
      colors.mint,
      84,
    );
    return;
  }
  lettering(ctx, one.story[0], { x: 50, y: 91.6 }, 0.18, canvasFont('body'), colors.snow, 84);
  lettering(ctx, one.story[1], { x: 50, y: 95.3 }, 0.18, canvasFont('body'), colors.snow, 84);
}

/** The card at the foot of the scene, for whatever moment the visit is in. */
export function card(ctx: Ctx, game: Game, shown: Showing | undefined) {
  panel(ctx, 6, 79.5, 88, 18.5, colors.night, 0.86);
  collection(ctx, game);
  if (shown) {
    story(ctx, shown);
    return;
  }
  const complete = game.completedAt !== undefined;
  const title = complete
    ? 'Collection complete! The wagon is full.'
    : `${String(game.found.length)} of ${String(ARTIFACTS.length)} artifacts found`;
  const hint = complete ? 'Tap to begin a new journey' : 'Tap the crystal to summon another';
  lettering(
    ctx,
    title,
    { x: 50, y: 87.6 },
    0.2,
    canvasFont('body', 'bold'),
    complete ? colors.mint : colors.gold,
    84,
  );
  lettering(ctx, hint, { x: 50, y: 93.2 }, 0.19, canvasFont('body'), colors.snow, 84);
}
