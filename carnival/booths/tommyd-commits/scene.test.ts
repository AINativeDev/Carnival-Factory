import { describe, expect, it } from 'vitest';
import { stillSeated } from './audience';
import { cardFor, NOW_SHOWING } from './film';
import { advance, newGame, type Game } from './game';
import { mouthAt, speakerAt, TURN } from './hosts';
import { hintFor } from './hud';
import { BANNER, bulbBrightness, MARQUEE } from './marquee';
import { FRAME, SIZE, tap } from './test-frames';

const playing = (): Game => advance(newGame(0), FRAME, tap(SIZE / 2), SIZE);

describe('the hosts', () => {
  it('take turns to talk', () => {
    expect(speakerAt(0)).toBe(0);
    expect(speakerAt(TURN + 0.1)).toBe(1);
    expect(speakerAt(2 * TURN + 0.1)).toBe(0);
    expect(speakerAt(-5)).toBe(0);
  });

  it('open and close their mouths as they talk, never wider than open', () => {
    const mouths = Array.from({ length: 200 }, (_, i) => mouthAt(i / 20));
    expect(Math.min(...mouths)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...mouths)).toBeLessThanOrEqual(1);
    expect(Math.max(...mouths)).toBeGreaterThan(0.5);
  });
});

describe('the screen', () => {
  it('opens a round with "Now showing", then plays the episode, and ends on a card', () => {
    const game = playing();
    expect(cardFor(game, 0.5)).toBe('now-showing');
    expect(cardFor(game, NOW_SHOWING + 0.1)).toBeUndefined();
    expect(cardFor(newGame(0), 0.5)).toBeUndefined();
    expect(cardFor({ ...game, phase: 'ended' }, 10)).toBe('the-end');
  });
});

describe('the signs', () => {
  it('name the theater and point to the podcast', () => {
    expect(MARQUEE).toBe('THE AIND THEATER');
    expect(BANNER).toContain('AI Native Dev podcast on YouTube');
  });

  it('chase their bulbs gently, never dark and never past full', () => {
    const bulbs = Array.from({ length: 300 }, (_, i) => bulbBrightness(i % 36, i * 37));
    expect(Math.min(...bulbs)).toBeGreaterThanOrEqual(0.35);
    expect(Math.max(...bulbs)).toBeLessThanOrEqual(1);
  });

  it('tell the visitor what to do, and how it sounds while they play', () => {
    expect(hintFor(newGame(0), 'right', 0)).toContain('Tap to play');
    expect(hintFor({ ...playing(), phase: 'ended' }, 'right', 0)).toBe('Tap to play again');
    expect(hintFor(playing(), 'loud', 10)).toBe('Too loud! Turn it down  30s');
    expect(hintFor(playing(), 'quiet', 39.5)).toContain('Too quiet');
    expect(hintFor(playing(), 'right', 50)).toBe('Just right!  0s');
  });
});

describe('the audience', () => {
  it('stays seated while patient, and leaves as patience runs out', () => {
    const seats = Array.from({ length: 20 }, (_, n) => n);
    expect(seats.every((n) => stillSeated(n, 1))).toBe(true);
    expect(seats.some((n) => !stillSeated(n, 0.3))).toBe(true);
    expect(seats.some((n) => stillSeated(n, 0))).toBe(false);
  });
});
