/**
 * How the workflows that file an issue for the implement loop hand it over
 * (docs/adr/0073-ticket-handoff.md): mutation.yml, maintenance.yml and
 * tessl-docs.yml each keep one open issue under their kind label, and the
 * factory starts on it when GitHub Actions' own bot adds `tessl` with that
 * label already there (tessl.json). A run can stop at any step, and the next
 * run must still hand the work over, never file a second issue, never take an
 * issue back from a person, and never start a second fix while one runs.
 *
 * Run as `node scripts/ticket-handoff.ts <kind label> <title> <body file>`,
 * with GH_TOKEN and GH_REPO set.
 */
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { safePath } from './safe-path.ts';

/** GitHub Actions' own bot, by numeric id: the sender the implement triggers accept (ADR 0003). */
export const ACTIONS_BOT = 41898282;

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
  labels: string[];
  body: string;
  events: LabelEvent[];
  comments: IssueComment[];
}

/**
 * What the run does. `file`: open the issue with its kind label, then add
 * `tessl`. `hand-over`: update the body and add `tessl`. `hand-over-again`:
 * update the body, then take `tessl` off and add it again, so the factory gets
 * the new work. `update`: only the body, since a person took it back. `wait`:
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

/** What this run does with the open issue, or with none, given the work it found. */
export function handoff(ticket: Ticket | undefined, body: string, now: Date): Handoff {
  if (!ticket) return 'file';
  if (!ticket.labels.includes(TESSL)) {
    const last = ticket.events.at(-1);
    const tookBack = last?.event === 'unlabeled' && last.actor?.id !== ACTIONS_BOT;
    return tookBack ? 'update' : 'hand-over';
  }
  if (sameWork(ticket.body, body)) return 'nothing';
  return runInProgress(ticket, now) ? 'wait' : 'hand-over-again';
}

/** One call a step makes on an open issue: take `tessl` off, write the new body, or add `tessl`. */
export type Edit = 'remove' | 'body' | 'add';

/**
 * The calls a step makes on an open issue, in order. Handing over again takes
 * `tessl` off before the new body goes in: a run that stops after the body
 * would otherwise leave the new work under the old label, which every later
 * run reads as work already handed over.
 */
export function edits(step: Handoff, newWork: boolean): Edit[] {
  const body: Edit[] = newWork ? ['body'] : [];
  if (step === 'hand-over-again') return ['remove', ...body, 'add'];
  if (step === 'hand-over') return [...body, 'add'];
  return step === 'update' ? body : [];
}

/* v8 ignore start -- the command line: GitHub, through gh */
if (process.argv[1]?.endsWith('ticket-handoff.ts')) {
  const [kind, title, bodyFile] = process.argv.slice(2);
  if (!kind || !title || !bodyFile)
    throw new Error('Usage: ticket-handoff.ts <kind> <title> <body file>');
  const gh = (...args: string[]) => execFileSync('gh', args, { encoding: 'utf8' }).trim();
  const lines = <T>(out: string) =>
    out
      .split('\n')
      .filter(Boolean)
      .map((line) => JSON.parse(line) as T);
  // One resolved path for reading, comparing and uploading, so gh sends the file
  // that was compared even when the script runs from a subfolder.
  const bodyPath = safePath(bodyFile);
  const body = readFileSync(bodyPath, 'utf8');
  // The oldest open one, so every run settles on the same issue.
  const open = gh(
    'issue',
    'list',
    '--label',
    kind,
    '--state',
    'open',
    '--json',
    'number,body,labels',
    '--jq',
    'sort_by(.number) | .[0] // empty | {number, body, labels: [.labels[].name]}',
  );
  const found = open
    ? (JSON.parse(open) as { number: number; body: string; labels: string[] })
    : undefined;
  const ticket = found && {
    ...found,
    events: lines<LabelEvent>(
      gh(
        'api',
        '--paginate',
        `repos/{owner}/{repo}/issues/${found.number}/events`,
        '--jq',
        '.[] | select(.label.name == "tessl") | {event, created_at, actor: {id: .actor.id}}',
      ),
    ),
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
    const url = gh('issue', 'create', '--title', title, '--body-file', bodyPath, '--label', kind);
    gh('issue', 'edit', url, '--add-label', TESSL);
  } else if (found) {
    const issue = String(found.number);
    const call = {
      remove: ['--remove-label', TESSL],
      body: ['--body-file', bodyPath],
      add: ['--add-label', TESSL],
    };
    for (const edit of edits(step, !sameWork(found.body, body)))
      gh('issue', 'edit', issue, ...call[edit]);
  }
}
/* v8 ignore stop */
