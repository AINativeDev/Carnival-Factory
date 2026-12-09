/**
 * The people and things in front of the counter: the cork gun on its tether,
 * turning to follow the sights and kicking back as it fires; the elf who runs
 * the gallery, whose eyes follow the sights and who cheers every hit; and the
 * grand prize, a plush polar bear sitting in the snow.
 */
import { shadow } from '../../../src/northpole/diorama';
import { theme } from '../../../src/northpole/theme';
import { blob, type Ctx } from './brushes';
import type { Pop } from './game';

const { colors } = theme;

/** Where the cork gun rests on the counter, and how long it is. */
const MUZZLE_FROM = { x: 50, y: 79 };
const BARREL = 15;
/** How long the gun kicks back after a shot, in ms. */
const KICK = 160;

/** The angle from the gun's rest to the sights, kept to the gallery above the counter. */
export function gunAngle(aim: { x: number; y: number }): number {
  const angle = Math.atan2(aim.y - MUZZLE_FROM.y, aim.x - MUZZLE_FROM.x);
  // Sights below the gun keep it pointing at the nearer end of the gallery.
  if (angle > Math.PI / 2 || angle < -Math.PI + 0.35) return -Math.PI + 0.35;
  return Math.min(-0.35, angle);
}

/** Where the muzzle is when the gun points along `angle`. */
export function muzzle(angle: number): { x: number; y: number } {
  return {
    x: MUZZLE_FROM.x + Math.cos(angle) * BARREL,
    y: MUZZLE_FROM.y + Math.sin(angle) * BARREL * 0.8,
  };
}

/** The cork gun, aimed along `angle`, kicked back by the newest shot. */
export function corkGun(ctx: Ctx, angle: number, lastShot: number | undefined, time: number) {
  const since = lastShot === undefined ? KICK : time - lastShot;
  const kick = since < KICK ? (1 - since / KICK) * 2 : 0;
  ctx.strokeStyle = colors.muted;
  ctx.lineWidth = 0.35;
  ctx.beginPath();
  ctx.moveTo(MUZZLE_FROM.x - 8, 76);
  ctx.quadraticCurveTo(MUZZLE_FROM.x - 6, 82, MUZZLE_FROM.x - Math.cos(angle) * 5, 80);
  ctx.stroke();
  ctx.save();
  ctx.translate(MUZZLE_FROM.x - Math.cos(angle) * kick, MUZZLE_FROM.y - Math.sin(angle) * kick);
  ctx.rotate(angle);
  ctx.scale(1, 0.85);
  ctx.fillStyle = colors.cocoa;
  ctx.fillRect(-7.5, -1.2, 9, 3.6);
  ctx.fillStyle = colors.wood;
  ctx.fillRect(-7, -1.8, 8, 3);
  ctx.fillStyle = colors.slabShade;
  ctx.fillRect(1, -0.4, BARREL - 1, 1.8);
  ctx.fillStyle = colors.slab;
  ctx.fillRect(1, -0.9, BARREL - 1, 1.3);
  ctx.fillStyle = colors.gold;
  ctx.fillRect(BARREL - 1.5, -1.1, 1.5, 2.4);
  // A fresh cork sits in the muzzle again once the last one has flown.
  if (since > KICK) {
    ctx.fillStyle = colors.cream;
    ctx.fillRect(BARREL, -0.7, 1.4, 1.6);
  }
  ctx.restore();
}

/** What the elf is doing: cheering a hit, holding up the prize, or calling people over. */
export type Mood = 'cheer' | 'prize' | 'call';

/** The elf's mood from the newest pop and the phase: a hit in the last moment gets a cheer. */
export function moodOf(pops: readonly Pop[], ended: boolean, time: number): Mood {
  const newest = pops.at(-1);
  if (newest && newest.points > 0 && time - newest.at < 600) return 'cheer';
  return ended ? 'prize' : 'call';
}

/** The elf who runs the gallery, standing in the snow at the left, looking towards `look`. */
export function attendant(ctx: Ctx, mood: Mood, look: { x: number; y: number }, time: number) {
  const x = 15;
  const hop = mood === 'cheer' ? Math.abs(Math.sin(time / 90)) * 2 : Math.sin(time / 600) * 0.4;
  const feet = 98;
  shadow(ctx, x, feet, 10);
  const y = feet - hop;
  ctx.fillStyle = colors.pineDark;
  ctx.fillRect(x - 2.6, y - 4, 2, 4);
  ctx.fillRect(x + 0.6, y - 4, 2, 4);
  ctx.fillStyle = colors.pine;
  ctx.beginPath();
  ctx.moveTo(x - 4.5, y - 3.5);
  ctx.lineTo(x - 3, y - 12);
  ctx.lineTo(x + 3, y - 12);
  ctx.lineTo(x + 4.5, y - 3.5);
  ctx.fill();
  ctx.fillStyle = colors.gold;
  ctx.fillRect(x - 3.6, y - 6.5, 7.2, 1);
  // Arms: up for a cheer or the prize, one waving people over otherwise.
  const up = mood === 'call' ? 0.6 + Math.sin(time / 260) * 0.5 : 2.4 + Math.sin(time / 120) * 0.2;
  ctx.strokeStyle = colors.pine;
  ctx.lineWidth = 1.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x + 2.6, y - 11);
  ctx.lineTo(x + 2.6 + Math.cos(-up) * 5, y - 11 + Math.sin(-up) * 5);
  ctx.moveTo(x - 2.6, y - 11);
  ctx.lineTo(
    x - 2.6 - (mood === 'call' ? 2 : Math.cos(-up) * 5),
    y - 11 + (mood === 'call' ? 3.5 : Math.sin(-up) * 5),
  );
  ctx.stroke();
  const head = y - 15;
  ctx.fillStyle = colors.cream;
  blob(ctx, x, head, 3.2);
  blob(ctx, x - 3.4, head - 0.4, 0.8, 1.4);
  blob(ctx, x + 3.4, head - 0.4, 0.8, 1.4);
  ctx.fillStyle = colors.horizon;
  blob(ctx, x - 1.8, head + 1.2, 0.8, 0.5);
  blob(ctx, x + 1.8, head + 1.2, 0.8, 0.5);
  const gaze = Math.atan2(look.y - head, look.x - x);
  ctx.fillStyle = colors.ink;
  for (const side of [-1.2, 1.2])
    blob(ctx, x + side + Math.cos(gaze) * 0.5, head - 0.3 + Math.sin(gaze) * 0.5, 0.45);
  ctx.strokeStyle = colors.ink;
  ctx.lineWidth = 0.4;
  ctx.beginPath();
  ctx.arc(x, head + 1, mood === 'call' ? 1 : 1.4, 0.2, Math.PI - 0.2);
  ctx.stroke();
  ctx.fillStyle = colors.berry;
  ctx.beginPath();
  ctx.moveTo(x - 3.4, head - 1.6);
  ctx.quadraticCurveTo(x, head - 9, x + 4 + Math.sin(time / 500), head - 7);
  ctx.lineTo(x + 3.4, head - 1.6);
  ctx.fill();
  ctx.fillStyle = colors.snow;
  ctx.fillRect(x - 3.6, head - 2.4, 7.2, 1.3);
  blob(ctx, x + 4 + Math.sin(time / 500), head - 7, 1);
}

/** The grand prize: a plush polar bear in the snow at the right, bouncing when it's won. */
export function polarBear(ctx: Ctx, bouncing: boolean, time: number): void {
  const x = 86;
  const y = 97 - (bouncing ? Math.abs(Math.sin(time / 160)) * 2.5 : 0);
  shadow(ctx, x, 98, 12);
  ctx.fillStyle = colors.snowShade;
  blob(ctx, x + 0.6, y - 4.4, 5.4, 4.6);
  ctx.fillStyle = colors.snow;
  blob(ctx, x, y - 4.8, 5, 4.4);
  blob(ctx, x - 3.4, y - 0.8, 2, 1.4);
  blob(ctx, x + 3.4, y - 0.8, 2, 1.4);
  blob(ctx, x, y - 11, 3.6, 3.2);
  blob(ctx, x - 2.8, y - 13.6, 1.2);
  blob(ctx, x + 2.8, y - 13.6, 1.2);
  ctx.fillStyle = colors.snowShade;
  blob(ctx, x, y - 10, 1.6, 1.1);
  ctx.fillStyle = colors.ink;
  blob(ctx, x - 1.3, y - 11.8, 0.4);
  blob(ctx, x + 1.3, y - 11.8, 0.4);
  blob(ctx, x, y - 10.4, 0.6, 0.4);
  ctx.fillStyle = colors.berry;
  blob(ctx, x - 1.4, y - 7.8, 1.3, 0.8);
  blob(ctx, x + 1.4, y - 7.8, 1.3, 0.8);
}
