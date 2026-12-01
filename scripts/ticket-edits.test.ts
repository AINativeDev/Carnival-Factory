import { describe, expect, it } from 'vitest';
import { ACTIONS_BOT, edits, personActedSince } from './ticket-edits.ts';

const event = (kind: string, id: number | null) => ({
  event: kind,
  created_at: '2026-12-01T12:00:00Z',
  actor: id === null ? null : { id },
});

describe('the calls each step makes', () => {
  it('takes tessl off before writing the new work, so a stop between them is handed over next run', () => {
    expect(edits('hand-over-again', true)).toEqual(['remove', 'body', 'add']);
  });

  it('writes the body only when the work is new', () => {
    expect(edits('hand-over', true)).toEqual(['body', 'add']);
    expect(edits('hand-over', false)).toEqual(['add']);
    expect(edits('hand-over-again', false)).toEqual(['remove', 'add']);
    expect(edits('update', true)).toEqual(['body']);
    expect(edits('update', false)).toEqual([]);
  });

  it('touches nothing while waiting, when there is nothing new, or before the issue exists', () => {
    expect(edits('wait', true)).toEqual([]);
    expect(edits('nothing', false)).toEqual([]);
    expect(edits('file', true)).toEqual([]);
  });
});

describe('a person acting while the run edits', () => {
  const read = [event('labeled', ACTIONS_BOT)];

  it('goes on when nothing happened to tessl since the run read the issue', () => {
    expect(personActedSince(read, read)).toBe(false);
  });

  it("goes on after the run's own removal, which the Actions bot makes", () => {
    expect(personActedSince(read, [...read, event('unlabeled', ACTIONS_BOT)])).toBe(false);
  });

  it('stops when a person took tessl off after the run read the issue', () => {
    expect(personActedSince(read, [...read, event('unlabeled', 583231)])).toBe(true);
  });

  it("stops when a person's removal came before the run's own", () => {
    const now = [...read, event('unlabeled', 583231), event('unlabeled', ACTIONS_BOT)];
    expect(personActedSince(read, now)).toBe(true);
  });

  it('stops for a person adding tessl back, or an actor GitHub no longer names', () => {
    expect(personActedSince(read, [...read, event('labeled', 583231)])).toBe(true);
    expect(personActedSince(read, [...read, event('unlabeled', null)])).toBe(true);
  });

  it("ignores a person's events from before the run read the issue", () => {
    const before = [event('unlabeled', 583231), event('labeled', ACTIONS_BOT)];
    expect(personActedSince(before, before)).toBe(false);
  });
});
