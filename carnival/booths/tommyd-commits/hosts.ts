/**
 * The two podcast hosts at their microphones, drawn as friendly cartoon
 * figures in the screen's own units. They carry first-name tags, so the screen
 * says who they are without pretending to be a portrait.
 */
import { signFont, theme } from '../../../src/northpole/theme';
import { waveLevel } from './reels';

const { colors } = theme;

/** What sets one host apart: hair, shirt, and whether they wear glasses. */
export interface Host {
  name: string;
  hair: string;
  shirt: string;
  glasses: boolean;
}

/** The two hosts, left and right. */
export const HOSTS: readonly [Host, Host] = [
  { name: 'Guy', hair: colors.cocoa, shirt: colors.violet, glasses: true },
  { name: 'Simon', hair: colors.gingerbread, shirt: colors.pine, glasses: false },
];

/** Draws one host with their head at (x, y), `s` tall in all, nodding gently with `time`. */
export function drawHost(
  ctx: CanvasRenderingContext2D,
  host: Host,
  x: number,
  y: number,
  s: number,
  time: number,
) {
  const nod = Math.sin(time / 700 + x) * s * 0.02;
  ctx.fillStyle = host.shirt;
  ctx.beginPath();
  ctx.ellipse(x, y + s * 0.62, s * 0.34, s * 0.3, 0, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = colors.snowShade;
  ctx.beginPath();
  ctx.arc(x, y + nod, s * 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = host.hair;
  ctx.beginPath();
  ctx.arc(x, y + nod - s * 0.04, s * 0.2, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = colors.ink;
  ctx.fillRect(x - s * 0.09, y + nod, s * 0.04, s * 0.04);
  ctx.fillRect(x + s * 0.05, y + nod, s * 0.04, s * 0.04);
  if (host.glasses) {
    ctx.strokeStyle = colors.ink;
    ctx.lineWidth = s * 0.015;
    ctx.strokeRect(x - s * 0.12, y + nod - s * 0.02, s * 0.1, s * 0.08);
    ctx.strokeRect(x + s * 0.02, y + nod - s * 0.02, s * 0.1, s * 0.08);
  }
  ctx.fillStyle = colors.cream;
  ctx.fillRect(x - s * 0.2, y + s * 0.5, s * 0.4, s * 0.12);
  ctx.fillStyle = colors.ink;
  ctx.font = signFont('rounded', Math.max(2, s * 0.09));
  ctx.textAlign = 'center';
  ctx.fillText(host.name, x, y + s * 0.59);
}

/** A table microphone at (x, y) with `s` as the host's size, and a few sound waves rising from it. */
export function drawMicrophone(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  s: number,
  time: number,
) {
  ctx.fillStyle = colors.night;
  ctx.fillRect(x - s * 0.015, y, s * 0.03, s * 0.14);
  ctx.fillStyle = colors.slabShade;
  ctx.beginPath();
  ctx.arc(x, y, s * 0.05, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = colors.glow;
  ctx.lineWidth = s * 0.015;
  for (let n = 0; n < 3; n++) {
    ctx.globalAlpha = 0.2 + 0.5 * waveLevel(time, n + x);
    ctx.beginPath();
    ctx.arc(x, y, s * (0.09 + n * 0.05), -Math.PI * 0.85, -Math.PI * 0.15);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}
