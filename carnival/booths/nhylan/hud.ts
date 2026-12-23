/**
 * What the booth says over the scene: its name, the round's score and the
 * visit's best, the verdict on each tap where it landed, the four beats of
 * the bar, and a one-line hint at the foot of the square.
 */
import { theme } from '../../../src/northpole/theme';
import { label } from './lettering';
import { BEAT, beatPhase, type Oratorio, PHRASE, type Verdict } from './tempo';

const { colors } = theme;

/** How long a tap's verdict shows, in ms. */
const VERDICT = 1100;

/** What the verdict on a tap says. */
function wordsFor(kind: Verdict) {
  if (kind === 'perfect') return 'On the beat!';
  return kind === 'good' ? 'Nearly!' : 'Off the beat';
}

/** A soft dark panel behind lettering. */
function panel(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  ctx.fillStyle = colors.surface;
  ctx.globalAlpha *= 0.8;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 2.5);
  ctx.fill();
  ctx.globalAlpha = 1;
}

/** What to do next, for whoever is there. */
export function hintFor(show: Oratorio, someone: boolean) {
  if (show.taps >= PHRASE)
    return `Bravo! ${String(show.score)} of ${String(PHRASE * 2)}. Tap to play again`;
  if (show.taps > 0)
    return `Beat ${String(show.taps)} of ${String(PHRASE)}: tap as the baton falls`;
  return someone ? 'Tap in time with the conductor’s baton' : 'Tap to conduct the oratorio';
}

/** The verdict on the last tap, rising and fading where it landed. */
function verdict(ctx: CanvasRenderingContext2D, show: Oratorio, time: number) {
  const { verdict: last } = show;
  if (!last || time - last.at > VERDICT) return;
  const t = (time - last.at) / VERDICT;
  const x = Math.max(16, Math.min(84, last.x));
  const y = Math.max(20, last.y - 6 - t * 4);
  ctx.globalAlpha = 1 - Math.max(0, t - 0.6) / 0.4;
  panel(ctx, x - 13, y - 2.8, 26, 5.6);
  ctx.globalAlpha = 1 - Math.max(0, t - 0.6) / 0.4;
  label(
    ctx,
    wordsFor(last.kind),
    { x, y, height: 3.4, width: 24 },
    last.kind === 'off' ? colors.snow : colors.gold,
  );
  ctx.globalAlpha = 1;
}

/** The four beats of the bar, the current one lit and fading towards the next. */
function beatsOfTheBar(ctx: CanvasRenderingContext2D, time: number) {
  const now = Math.floor(time / BEAT) % 4;
  const fade = 1 - beatPhase(time);
  for (let n = 0; n < 4; n++) {
    ctx.fillStyle = n === now ? colors.gold : colors.snow;
    ctx.globalAlpha = n === now ? 0.5 + fade * 0.5 : 0.45;
    ctx.beginPath();
    ctx.arc(44 + n * 4, 88.4, n === now ? 1.1 + fade * 0.4 : 0.8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/** The whole HUD at `time`; `someone` is whether a pointer is over the square. */
export function drawHud(
  ctx: CanvasRenderingContext2D,
  show: Oratorio,
  time: number,
  someone: boolean,
) {
  panel(ctx, 64, 2, 34, 11);
  label(
    ctx,
    'Bach Penguin',
    { x: 81, y: 5.6, height: 3.6, width: 31 },
    colors.glow,
    'center',
    true,
  );
  label(ctx, 'Oratorio', { x: 81, y: 10, height: 3.2, width: 31 }, colors.snow, 'center', true);
  panel(ctx, 2, 2, 24, 11);
  label(
    ctx,
    `♪ ${String(show.score)} / ${String(PHRASE * 2)}`,
    { x: 4, y: 5.8, height: 3.4, width: 20 },
    colors.gold,
    'left',
  );
  label(
    ctx,
    `best ${String(show.best)}`,
    { x: 4, y: 10, height: 2.4, width: 20 },
    colors.snow,
    'left',
  );
  verdict(ctx, show, time);
  beatsOfTheBar(ctx, time);
  panel(ctx, 8, 91, 84, 7);
  label(ctx, hintFor(show, someone), { x: 50, y: 94.6, height: 2.8, width: 80 }, colors.snow);
}
