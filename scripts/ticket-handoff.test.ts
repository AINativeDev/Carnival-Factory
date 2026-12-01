import { describe, expect, it } from 'vitest';
import { ACTIONS_BOT } from './ticket-edits.ts';
import {
  RUN_HOURS,
  handoff,
  issueBody,
  runInProgress,
  sameWork,
  tesslOn,
  type Ticket,
} from './ticket-handoff.ts';

const now = new Date('2026-12-01T12:00:00Z');
const hoursAgo = (hours: number) => new Date(now.getTime() - hours * 3_600_000).toISOString();
const handed = (hours: number, id = ACTIONS_BOT) => ({
  event: 'labeled',
  created_at: hoursAgo(hours),
  actor: { id },
});
const takenBack = (hours: number, id: number) => ({ ...handed(hours, id), event: 'unlabeled' });
const factory = (body: string, hours: number) => ({
  body: `${body}\n\n<!-- tessl-factory -->`,
  created_at: hoursAgo(hours),
  user: { type: 'Bot' },
});
const working = (hours: number) =>
  factory("Tessl is working on this. I'll post the pull request here when it's ready.", hours);

const ticket = (over: Partial<Ticket> = {}): Ticket => ({
  body: 'Old work',
  events: [handed(30)],
  comments: [working(29), factory('PR opened: https://example.test/pull/1', 28)],
  ...over,
});

describe('the body on standard input', () => {
  it('is the text the workflow piped in, as it came', () => {
    expect(issueBody('Debt\n')).toBe('Debt\n');
  });

  it('refuses an empty body, or one of only spaces', () => {
    expect(() => issueBody('')).toThrow('Usage: ticket-handoff.ts <kind> <title> < body.md');
    expect(() => issueBody(' \n')).toThrow('Usage');
  });
});

describe('the same work', () => {
  it('ignores which Actions run found it, and the space round it', () => {
    expect(
      sameWork(
        'Debt\nhttps://github.com/o/r/actions/runs/111\n',
        ' Debt\nhttps://github.com/o/r/actions/runs/222',
      ),
    ).toBe(true);
    expect(sameWork('https://github.com/o/r/actions/runs/1', 'https://github.com/o/r')).toBe(false);
    expect(sameWork('Reports: /actions/runs/1', 'Reports: /actions/runs/')).toBe(true);
  });

  it('is new work when anything else changed', () => {
    expect(sameWork('Debt in a.ts', 'Debt in b.ts')).toBe(false);
  });
});

describe('a run in progress', () => {
  it('starts at the label added last, not one taken off', () => {
    const reply = factory('PR opened', 1.5);
    const relabelled = ticket({
      events: [handed(2), takenBack(1, ACTIONS_BOT)],
      comments: [reply],
    });
    expect(runInProgress(relabelled, now)).toBe(false);
  });

  it('never counts a comment from before the handoff, or with nobody behind it', () => {
    const atHandoff = factory('PR opened', 2);
    const nobody = { ...factory('PR opened', 1), user: null };
    expect(runInProgress(ticket({ events: [handed(2)], comments: [atHandoff, nobody] }), now)).toBe(
      true,
    );
  });

  it('never counts a bot comment without the factory’s marker', () => {
    const other = { body: 'Deployed', created_at: hoursAgo(1), user: { type: 'Bot' } };
    expect(runInProgress(ticket({ events: [handed(2)], comments: [other] }), now)).toBe(true);
  });

  it('is the factory working since the last handoff, without a word back yet', () => {
    expect(runInProgress(ticket({ events: [handed(2)], comments: [working(1)] }), now)).toBe(true);
  });

  it('is over once the factory has said more than that it started', () => {
    expect(runInProgress(ticket(), now)).toBe(false);
  });

  it('counts only what the factory said after the latest handoff', () => {
    const later = ticket({ events: [handed(30), handed(1)] });
    expect(runInProgress(later, now)).toBe(true);
  });

  it('never counts a person writing the factory’s marker', () => {
    const forged = { ...factory('PR opened', 1), user: { type: 'User' } };
    expect(runInProgress(ticket({ events: [handed(2)], comments: [forged] }), now)).toBe(true);
  });

  it('is over after its hours, even when the factory said nothing', () => {
    const quiet = ticket({ comments: [] });
    expect(runInProgress({ ...quiet, events: [handed(RUN_HOURS - 0.1)] }, now)).toBe(true);
    expect(runInProgress({ ...quiet, events: [handed(RUN_HOURS)] }, now)).toBe(false);
  });

  it('is none when the issue was never handed over', () => {
    expect(runInProgress(ticket({ events: [] }), now)).toBe(false);
  });
});

describe('whether tessl is on', () => {
  it('is its latest event: on after a labeled, off after an unlabeled or with none', () => {
    expect(tesslOn([handed(30)])).toBe(true);
    expect(tesslOn([handed(30), takenBack(1, 70908)])).toBe(false);
    expect(tesslOn([handed(30), takenBack(2, 70908), handed(1)])).toBe(true);
    expect(tesslOn([])).toBe(false);
  });
});

describe('the handoff', () => {
  it('files a new issue when none is open', () => {
    expect(handoff(undefined, 'Debt', now)).toBe('file');
  });

  it('hands over an issue that never got the tessl label', () => {
    const stranded = ticket({ events: [], comments: [] });
    expect(handoff(stranded, 'Old work', now)).toBe('hand-over');
    expect(handoff(stranded, 'New work', now)).toBe('hand-over');
  });

  it('hands over an issue whose label this job took off, then stopped before adding again', () => {
    const halfway = ticket({ events: [handed(30), takenBack(1, ACTIONS_BOT)] });
    expect(handoff(halfway, 'Old work', now)).toBe('hand-over');
  });

  it('leaves an issue alone when it can’t tell who took its label off', () => {
    const ghost = { ...takenBack(1, 1), actor: null };
    const stranded = ticket({ events: [handed(30), ghost] });
    expect(handoff(stranded, 'Old work', now)).toBe('update');
  });

  it('reads only the latest of many label events', () => {
    const events = [handed(40), takenBack(30, 70908), handed(20), takenBack(1, ACTIONS_BOT)];
    expect(handoff(ticket({ events }), 'Old work', now)).toBe('hand-over');
  });

  it('only updates an issue a person took back, leaving it with them', () => {
    const theirs = ticket({ events: [handed(30), takenBack(1, 70908)] });
    expect(handoff(theirs, 'New work', now)).toBe('update');
  });

  it('does nothing when the factory already has this work', () => {
    expect(handoff(ticket(), 'Old work', now)).toBe('nothing');
  });

  it('hands new work over again once the earlier run is done', () => {
    expect(handoff(ticket(), 'New work', now)).toBe('hand-over-again');
  });

  it('waits while a run is in progress, leaving the body for the next run to hand over', () => {
    expect(handoff(ticket({ events: [handed(2)], comments: [working(1)] }), 'New work', now)).toBe(
      'wait',
    );
  });

  it('hands nothing over when a person took tessl off after the issue was found, before its events were read', () => {
    // The label list said tessl was on; the events read after it hold the removal,
    // and the step comes from them, so the person's issue stays with them.
    const theirs = ticket({ events: [handed(30), takenBack(0.001, 70908)] });
    expect(handoff(theirs, 'New work', now)).toBe('update');
    expect(handoff(theirs, 'Old work', now)).toBe('update');
  });
});
