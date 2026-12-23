/**
 * The words on the drawing: the scene's caption in Ukrainian, English and
 * German, the booth's name with the year's six scenes as beads (the current
 * one lit), and the hint at the foot, which turns slowly through the three
 * languages. Its text is the booth's own, drawn with `fillText`.
 */
import { signFont, theme } from '../../../src/northpole/theme';
import { captionFor, hintFor, hintLanguage, inLanguage } from './captions';
import { BAND } from './embroidery';
import { STAGES, type Story } from './story';

const { colors } = theme;

/** Text at (x, y), drawn at `px` pixels and shrunk by `scale` into the drawing's units. */
function label(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  px: number,
  width: number,
  bold = true,
) {
  const scale = 0.2;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.font = signFont('serif', px, bold);
  ctx.fillText(text, 0, 0, width / scale);
  ctx.restore();
}

function panel(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  ctx.fillStyle = colors.night;
  ctx.globalAlpha = 0.72;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 2.5);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.strokeStyle = colors.gold;
  ctx.globalAlpha = 0.5;
  ctx.lineWidth = 0.3;
  ctx.stroke();
  ctx.globalAlpha = 1;
}

/** The scene's caption, top left: Ukrainian large, English and German below it. */
export function caption(ctx: CanvasRenderingContext2D, story: Story) {
  const words = captionFor(story.stage);
  panel(ctx, 4, BAND + 1.5, 42, 14);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = colors.glow;
  label(ctx, words.uk, 7, BAND + 6.5, 30, 36);
  ctx.fillStyle = colors.cream;
  label(ctx, `${words.en} · ${words.de}`, 7, BAND + 12, 18, 36, false);
}

/** The booth's name, top right, with a bead for each scene of the year and the year's count. */
export function yearBeads(ctx: CanvasRenderingContext2D, story: Story) {
  panel(ctx, 62, BAND + 1.5, 34, 14);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = colors.gold;
  label(ctx, 'Дідух · Didukh', 79, BAND + 5.5, 22, 30);
  const current = STAGES.indexOf(story.stage);
  STAGES.forEach((_, n) => {
    ctx.fillStyle = n === current ? colors.berry : n < current ? colors.gold : colors.surface;
    ctx.beginPath();
    ctx.arc(68 + n * 4.4, BAND + 10.5, n === current ? 1.4 : 1, 0, Math.PI * 2);
    ctx.fill();
  });
  if (story.year > 1) {
    ctx.fillStyle = colors.cream;
    label(ctx, `×${String(story.year)}`, 92.5, BAND + 10.6, 14, 5, false);
  }
}

/** The hint at the foot of the drawing, in one language at a time, fading from one to the next. */
export function hint(ctx: CanvasRenderingContext2D, story: Story, time: number) {
  const { language, alpha } = hintLanguage(time);
  panel(ctx, 12, 100 - BAND - 9, 76, 7.5);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = colors.snowLit;
  ctx.globalAlpha = alpha;
  label(ctx, inLanguage(hintFor(story, time), language), 50, 100 - BAND - 5.1, 20, 72);
  ctx.globalAlpha = 1;
}
