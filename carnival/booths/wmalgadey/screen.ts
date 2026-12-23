/**
 * Frost Smash on the cabinet's screen: a pixel-art stage at night, the
 * headband hero, an ice block hanging over the stage with its bar of ice left,
 * the bearded wrestler across the stage cheering each hit, the rising
 * uppercut cracking the block with a burst of pixel sparks, the cue ring that closes towards
 * each beat while someone plays, and the combo, the best and the banners.
 * Soft scanlines roll down the glass. All of it is clipped to the screen.
 */
import { theme } from '../../../src/northpole/theme';
import { type Ctx, rect, sprite } from './brushes';
import { SCREEN } from './cabinet';
import { BOUT, type Stage } from './game';
import { CONTACT, poseAt, type Pose } from './moves';
import { HERO_GUARD, HERO_UPPERCUT, INKS, spriteSize, WRESTLER } from './sprites';
import { banner, cueRing, readout, sparks } from './screen-text';

const { colors } = theme;

/** Drawing units to one of the game's pixels. */
const PX = 0.72;
/** Where the hero and the wrestler stand on the screen, and where each one starts. */
export const STAGE_FLOOR = SCREEN.y + SCREEN.h - 3;
const HERO_X = SCREEN.x + 2.4;
const WRESTLER_X = SCREEN.x + 13.6;

/** Where the hero's fist is in a pose: up high in the uppercut, forward on guard. */
export function fistOf(pose: Pose, bob: number) {
  const x = HERO_X + pose.forward;
  const top = STAGE_FLOOR - spriteSize(HERO_UPPERCUT).h * PX - pose.lift;
  if (pose.rising) return { x: x + 9.5 * PX, y: top + 0.5 * PX };
  return { x: x + 10.5 * PX, y: STAGE_FLOOR - 7.5 * PX + bob };
}

/** The stage behind the hero and the wrestler: night sky, a pixel moon, snowy peaks and the ring's floor. */
function backdrop(ctx: Ctx) {
  const { x, y, w, h } = SCREEN;
  rect(ctx, x, y, w, h, colors.night);
  rect(ctx, x + w - 4.5, y + 6.8, 1.8, 1.8, colors.cream);
  for (let k = 0; k < 6; k++) {
    const peak = 4 + ((k * 5) % 4);
    rect(ctx, x + k * 4.4, STAGE_FLOOR - peak, 4.4, peak, colors.mountain);
    rect(ctx, x + k * 4.4 + 1.4, STAGE_FLOOR - peak, 1.6, 1, colors.snow);
  }
  rect(ctx, x, STAGE_FLOOR, w, 3, colors.slabShade);
  rect(ctx, x, STAGE_FLOOR, w, 0.5, colors.snow);
}

/** The bar along the top: how much of the ice block is left, `ice` from 1 to 0, emptying from the right. */
function iceBar(ctx: Ctx, ice: number) {
  const { x, y, w } = SCREEN;
  const [left, width] = [x + 2, w - 4];
  rect(ctx, left - 0.2, y + 1, width + 0.4, 1.4, colors.ink);
  rect(ctx, left, y + 1.2, width, 1, colors.surface);
  rect(ctx, left, y + 1.2, width * ice, 1, colors.ice);
}

/** The ice block hanging where the uppercut meets it, cracked once for each hit of the bout, gone once smashed. */
function iceBlock(ctx: Ctx, ice: number, smashed: boolean) {
  if (smashed) return;
  const fist = fistOf(poseAt(CONTACT), 0);
  const [side, left, top] = [3.2, fist.x - 1.6, fist.y - 3.4];
  rect(ctx, left, top, side, side, colors.ice);
  rect(ctx, left, top, side, 0.6, colors.snow);
  rect(ctx, left + side - 0.6, top + 0.6, 0.6, side - 0.6, colors.snowShade);
  const cracks = Math.round((1 - ice) * BOUT);
  for (let k = 0; k < cracks; k++)
    rect(ctx, left + 0.6 + k * 0.7, top + 0.9 + ((k * 3) % 4) * 0.5, 0.3, 1.6, colors.ink, 0.7);
}

/** The hero, guarding or rising, slipping over on the ice when the round was lost. */
function hero(ctx: Ctx, pose: Pose, bob: number, stumbled: boolean) {
  const rows = pose.rising ? HERO_UPPERCUT : HERO_GUARD;
  const { h } = spriteSize(rows);
  const x = HERO_X + pose.forward - (stumbled ? 1.5 : 0);
  const top = STAGE_FLOOR - h * PX - pose.lift + pose.crouch * 1.2 + bob;
  ctx.save();
  if (stumbled) {
    ctx.translate(x + 4, STAGE_FLOOR);
    ctx.rotate(-0.35);
    ctx.translate(-x - 4, -STAGE_FLOOR);
  }
  sprite(ctx, rows, x, top, PX, INKS);
  ctx.restore();
}

/** The wrestler, the hero's cheering coach, hopping at each hit and bouncing for joy once the block is smashed. */
function wrestler(ctx: Ctx, pose: Pose, bob: number, smashed: boolean, time: number) {
  const { h } = spriteSize(WRESTLER);
  const hop = smashed ? Math.abs(Math.sin(time / 180)) * 1.4 : pose.cheer * 1.6;
  sprite(ctx, WRESTLER, WRESTLER_X, STAGE_FLOOR - h * PX - bob - hop, PX, INKS);
}

/** Soft scanlines over the glass, and a faint brighter band rolling down it. */
function scanlines(ctx: Ctx, time: number) {
  const { x, y, w, h } = SCREEN;
  for (let line = y; line < y + h; line += 1.1) rect(ctx, x, line, w, 0.3, colors.ink, 0.22);
  const roll = ((time / 4_000) % 1) * (h + 4) - 4;
  rect(ctx, x, y + roll, w, 3, colors.cream, 0.05);
  rect(ctx, x, y, w, h * 0.35, colors.cream, 0.04);
}

/** The whole game on the screen at `time`, as `stage` has it. */
export function screen(ctx: Ctx, stage: Stage, time: number) {
  const pose = poseAt(stage.since);
  // The hero and the wrestler bounce on their toes a pixel at a time, out of step with each other.
  const bob = Math.sin(time / 320) > 0 ? 0 : PX / 2;
  const sway = Math.sin(time / 410 + 1) > 0 ? 0 : PX / 2;
  ctx.save();
  ctx.beginPath();
  ctx.rect(SCREEN.x, SCREEN.y, SCREEN.w, SCREEN.h);
  ctx.clip();
  backdrop(ctx);
  iceBar(ctx, stage.ice);
  iceBlock(ctx, stage.ice, stage.smashed);
  wrestler(ctx, pose, sway, stage.smashed, time);
  hero(ctx, pose, pose.lift ? 0 : bob, stage.ended);
  const fist = fistOf(pose, bob);
  if (pose.spark !== undefined) sparks(ctx, fist, pose.spark);
  if (stage.cue !== undefined)
    cueRing(ctx, fistOf(poseAt(undefined), bob), stage.cue, stage.onBeat);
  readout(ctx, stage);
  banner(ctx, stage, (stage.since ?? Infinity) - CONTACT);
  scanlines(ctx, time);
  ctx.restore();
}
