/**
 * How the workflows that file an issue for the implement loop hand it over
 * (docs/adr/0074-ticket-handoff.md): mutation.yml, maintenance.yml and
 * tessl-docs.yml each keep one open issue under their kind label, and the
 * factory starts on it when GitHub Actions' own bot adds `tessl` with that
 * label already there (tessl.json). A run can stop at any step, and the next
 * run must still hand the work over, never file a second issue, never take an
 * issue back from a person, and never start a second fix while one runs.
 *
 * Run as `node scripts/ticket-handoff.ts <kind label> <title> < body.md`, with
 * GH_TOKEN and GH_REPO set. The body comes on standard input, never as a path,
 * so the script opens no file a caller names.
 */
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { ACTIONS_BOT, edits, personActedSince } from './ticket-edits.ts';

/** The label that hands an issue to the factory. */
const TESSL = 'tessl';

/**
 * How long after a handoff a run may still be working, when the factory has
 * said nothing since. A run that updates a pull request it already linked
 * posts nothing, so without this cap its issue would never be handed over again.
 */
export const RUN_HOURS = 6;

/** The comment the factory posts as it starts: a run that has said only this is still going. */
const STARTED = 'Tessl is working on this.';

/** The marker that ends every comment the factory posts. */
const FACTORY_MARKER = '<!-- tessl-factory -->';

/** One `labeled` or `unlabeled` event of the issue's `tessl` label, as the API gives it. */
export interface LabelEvent {
  event: string;
  created_at: string;
  actor?: { id: number } | null;
}

/** One comment on the issue, as the API gives it. */
export interface IssueComment {
  body: string;
  created_at: string;
  user?: { type: string } | null;
}

/** The open issue under the kind label, and its record: its `tessl` label's events, oldest first. */
export interface Ticket {
  body: string;
  events: LabelEvent[];
  comments: IssueComment[];
}

/**
 * What the run does. `file`: open the issue with its kind label, then add
 * `tessl`. `hand-over`: update the body and add `tessl`. `hand-over-again`:
 * take `tessl` off, update the body and add it again, so the factory gets the
 * new work. `update`: only the body, since a person took it back. `wait`:
 * nothing, so the next run still sees new work and hands it over. `nothing`:
 * the factory already has this work.
 */
export type Handoff = 'file' | 'hand-over' | 'hand-over-again' | 'update' | 'wait' | 'nothing';

/**
 * Whether two bodies ask for the same work. The mutation debt links the
 * Actions run that found it, so a later run finding the same debt is not new work.
 */
export function sameWork(before: string, after: string) {
  const work = (body: string) => body.replace(/(?<=\/actions\/runs\/)\d+/g, '').trim();
  return work(before) === work(after);
}

/**
 * Whether the factory may still be working on the issue: handed over in the
 * last RUN_HOURS, and nothing from the factory since but that it started. A
 * person can't post as a bot, so a marker in their comment never counts.
 */
export function runInProgress(ticket: Ticket, now: Date) {
  const handed = ticket.events.filter((event) => event.event === 'labeled').at(-1);
  if (!handed) return false;
  const since = Date.parse(handed.created_at);
  const answered = ticket.comments.some(
    (comment) =>
      comment.user?.type === 'Bot' &&
      comment.body.includes(FACTORY_MARKER) &&
      !comment.body.startsWith(STARTED) &&
      Date.parse(comment.created_at) > since,
  );
  return !answered && now.getTime() - since < RUN_HOURS * 3_600_000;
}

/** The issue's body as the workflow piped it in: an empty one is a workflow that wrote nothing. */
export function issueBody(input: string) {
  if (!input.trim()) throw new Error('Usage: ticket-handoff.ts <kind> <title> < body.md');
  return input;
}

/**
 * Whether `tessl` is on the issue, from its label's latest event, never the
 * issue's label list: the step and the baseline the run checks against then
 * come from one read, so a person's removal before it is never missed (ADR 0074).
 */
export function tesslOn(events: LabelEvent[]) {
  return events.at(-1)?.event === 'labeled';
}

/** What this run does with the open issue, or with none, given the work it found. */
export function handoff(ticket: Ticket | undefined, body: string, now: Date): Handoff {
  if (!ticket) return 'file';
  if (!tesslOn(ticket.events)) {
    const last = ticket.events.at(-1);
    const tookBack = last?.event === 'unlabeled' && last.actor?.id !== ACTIONS_BOT;
    return tookBack ? 'update' : 'hand-over';
  }
  if (sameWork(ticket.body, body)) return 'nothing';
  return runInProgress(ticket, now) ? 'wait' : 'hand-over-again';
}

/* v8 ignore start -- the command line: GitHub, through gh */
if (process.argv[1]?.endsWith('ticket-handoff.ts')) {
  const [kind, title] = process.argv.slice(2);
  if (!kind || !title) throw new Error('Usage: ticket-handoff.ts <kind> <title> < body.md');
  const body = issueBody(readFileSync(0, 'utf8'));
  const gh = (...args: string[]) => execFileSync('gh', args, { encoding: 'utf8' }).trim();
  // gh reads the body from its own standard input, the same text this run compared.
  const withBody = (...args: string[]) =>
    execFileSync('gh', [...args, '--body-file', '-'], { encoding: 'utf8', input: body }).trim();
  const lines = <T>(out: string) =>
    out
      .split('\n')
      .filter(Boolean)
      .map((line) => JSON.parse(line) as T);
  // The oldest open one, so every run settles on the same issue.
  const open = gh(
    'issue',
    'list',
    '--label',
    kind,
    '--state',
    'open',
    '--json',
    'number,body',
    '--jq',
    'sort_by(.number) | .[0] // empty | {number, body}',
  );
  const found = open ? (JSON.parse(open) as { number: number; body: string }) : undefined;
  const tesslEvents = (issue: number) =>
    lines<LabelEvent>(
      gh(
        'api',
        '--paginate',
        `repos/{owner}/{repo}/issues/${String(issue)}/events`,
        '--jq',
        '.[] | select(.label.name == "tessl") | {event, created_at, actor: {id: .actor.id}}',
      ),
    );
  const ticket = found && {
    ...found,
    events: tesslEvents(found.number),
    comments: lines<IssueComment>(
      gh(
        'api',
        '--paginate',
        `repos/{owner}/{repo}/issues/${found.number}/comments`,
        '--jq',
        '.[] | {body, created_at, user: {type: .user.type}}',
      ),
    ),
  };
  const step = handoff(ticket, body, new Date());
  console.log(`${found ? `#${String(found.number)}` : 'No open issue'}: ${step}`);
  if (step === 'file') {
    // The kind label lands with the issue, so a run that stops here leaves one a
    // later run finds, and tessl is its own event, after the kind label is on.
    const url = withBody('issue', 'create', '--title', title, '--label', kind);
    gh('issue', 'edit', url, '--add-label', TESSL);
  } else if (found && ticket) {
    const issue = String(found.number);
    const call = {
      remove: () => gh('issue', 'edit', issue, '--remove-label', TESSL),
      body: () => withBody('issue', 'edit', issue),
      add: () => gh('issue', 'edit', issue, '--add-label', TESSL),
    };
    // Read tessl's events again before each call: a person who took the label
    // off since the first read has the issue now (ADR 0074).
    for (const edit of edits(step, !sameWork(found.body, body))) {
      if (personActedSince(ticket.events, tesslEvents(found.number))) {
        console.log(`#${issue}: a person changed tessl since this run read it, so it stops`);
        break;
      }
      call[edit]();
    }
  }
}
/* v8 ignore stop */
