import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * How the findings loop writes its tickets
 * (docs/adr/0090-tickets-a-maintainer-can-decide-from.md). The skill is
 * Tessl's own, so the loop's instructions are the one place this repository
 * says what a ticket leads with and how many problems it holds.
 */
const tessl = JSON.parse(readFileSync(join(import.meta.dirname, '..', 'tessl.json'), 'utf8')) as {
  loops: Partial<Record<string, { actions: Partial<Record<string, { instructions?: string }>> }>>;
};
const instructions =
  tessl.loops['turn-findings-into-tickets']?.actions['turn-findings-into-tickets']?.instructions ??
  '';

describe('the tickets the findings loop writes', () => {
  it('lead with five parts a maintainer can decide from, in this order', () => {
    const parts = [
      '**In one line:**',
      '**What it looks like:**',
      '**The fix:**',
      '**Risk:**',
      '**You decide:**',
    ];
    const places = parts.map((part) => instructions.indexOf(part));
    expect(places.every((place) => place >= 0)).toBe(true);
    expect(places).toEqual([...places].sort((a, b) => a - b));
  });

  it('hold one problem each, with a parent issue the factory never builds for a theme', () => {
    expect(instructions).toContain('One problem per ticket.');
    expect(instructions).toContain('sub-issue');
    // What splits two problems is whether one can be accepted alone, never which file they touch.
    expect(instructions).toContain('accept or decline alone, whichever files it touches');
    expect(instructions).toContain('A parent issue is never for the factory to build');
  });

  it('are not squeezed together by the skill’s limit of three a person', () => {
    const limit = /up to (\d+) tickets in a run/.exec(instructions)?.[1];
    expect(Number(limit)).toBeGreaterThan(3);
  });

  it('fit Tessl’s limit on instructions', () => {
    expect(instructions.length).toBeLessThanOrEqual(4096);
  });
});
