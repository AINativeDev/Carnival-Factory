/**
 * What the booth says over the scene: its name in the corner, the round's
 * fish and the visit's best, a word over the hole as each cast is judged,
 * a burst of snow where a tap lands, and a one-line hint at the foot.
 */
import { theme } from '../../../src/northpole/theme';
import { type Pond, roundOver, TRIES, type Verdict } from './fishing';
import { HOLE } from './layout';
import { label, panel } from './lettering';
import { stageOf } from './trip';

const { colors } = theme;

/** How long a cast's verdict and a tap's burst of snow show, in ms. */
const VERDICT = 1_800;
const BURST = 700;

/** What the verdict over the hole says for the way a cast went. */
export function verdictWords(kind: Verdict): string {
  if (kind === 'caught') return 'Got one!';
  if (kind === 'early') return 'Too soon! It swam off';
  return 'It got away!';
}

/** The hint at the foot of the square: what to do next, for whoever is there. */
export function hintFor(pond: Pond, someone: boolean, time: number): string {
  if (roundOver(pond)) return `${pond.caught} of ${TRIES} landed! Tap to fish again`;
  if (!someone) return 'Tap when the bobber dips to land a fish';
  const { stage } = stageOf(pond.trip, time);
  if (stage === 'wait') return 'Wait for it... tap when the bobber dips!';
  return 'Watch the hole: tap when the bobber dips';
}

/** A burst of snow spreading from where the last tap landed. */
function burst(ctx: CanvasRenderingContext2D, pond: Pond, time: number) {
  const { splash } = pond;
  if (!splash || time - splash.at > BURST) return;
  const k = (time - splash.at) / BURST;
  ctx.strokeStyle = colors.snowLit;
  ctx.lineWidth = 0.4;
  ctx.globalAlpha = 0.7 * (1 - k);
  ctx.beginPath();
  ctx.ellipse(splash.x, splash.y, 2 + k * 6, 1 + k * 3, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = colors.snow;
  ctx.globalAlpha = 1 - k;
  for (let n = 0; n < 10; n++) {
    const a = (n / 10) * Math.PI * 2;
    const reach = k * (6 + (n % 3));
    ctx.beginPath();
    ctx.arc(
      splash.x + Math.cos(a) * reach,
      splash.y + Math.sin(a) * reach * 0.6 - Math.sin(k * Math.PI) * 2,
      0.6,
      0,
      Math.PI * 2,
    );
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/** The verdict on the last cast, rising over the hole and fading. */
function verdict(ctx: CanvasRenderingContext2D, pond: Pond, time: number) {
  const { verdict: last } = pond;
  if (!last || time - last.at > VERDICT) return;
  const k = (time - last.at) / VERDICT;
  const fade = 1 - Math.max(0, k - 0.6) / 0.4;
  const y = HOLE.y - 22 - k * 4;
  ctx.globalAlpha = fade;
  panel(ctx, HOLE.x - 16, y - 3.2, 32, 6.4);
  ctx.globalAlpha = fade;
  const words = verdictWords(last.kind);
  const colour = last.kind === 'caught' ? colors.gold : colors.snow;
  label(ctx, words, { x: HOLE.x, y, height: 3.6, width: 30 }, colour);
  ctx.globalAlpha = 1;
}

/** The whole HUD at `time`; `someone` is whether the pointer is over the drawing. */
export function drawHud(ctx: CanvasRenderingContext2D, pond: Pond, time: number, someone: boolean) {
  panel(ctx, 2, 2, 30, 10);
  label(ctx, 'Igloo Home', { x: 4, y: 5.4, height: 3.6, width: 26 }, colors.glow, 'left');
  label(ctx, 'Ice fishing at dusk', { x: 4, y: 9.3, height: 2.4, width: 26 }, colors.snow, 'left');
  panel(ctx, 72, 2, 26, 10);
  label(
    ctx,
    `Fish ${String(pond.caught)} / ${String(TRIES)}`,
    { x: 74, y: 5.4, height: 3.4, width: 22 },
    colors.gold,
    'left',
  );
  label(
    ctx,
    `best ${String(pond.best)}`,
    { x: 74, y: 9.3, height: 2.4, width: 22 },
    colors.snow,
    'left',
  );
  verdict(ctx, pond, time);
  burst(ctx, pond, time);
  panel(ctx, 10, 91, 80, 7);
  label(ctx, hintFor(pond, someone, time), { x: 50, y: 94.6, height: 2.9, width: 76 }, colors.snow);
}
