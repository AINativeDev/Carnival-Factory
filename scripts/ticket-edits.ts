/**
 * The calls the ticket handoff (scripts/ticket-handoff.ts,
 * docs/adr/0074-ticket-handoff.md) makes on an open issue once it has decided
 * its step, and when it must stop between them.
 */
import type { Handoff, LabelEvent } from './ticket-handoff.ts';

/** GitHub Actions' own bot, by numeric id: the sender the implement triggers accept (ADR 0003), and the one whose label changes are the handoff's own. */
export const ACTIONS_BOT = 41898282;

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

/**
 * Whether anyone but the Actions bot changed `tessl` since the run read the
 * issue, given its label's events then and now, oldest first. The step was
 * decided on the first read of these events, so a person who took the label off in between
 * has taken the issue back, and the run makes no more calls: adding `tessl`
 * again would hand their issue to the factory over their removal.
 */
export function personActedSince(read: LabelEvent[], now: LabelEvent[]) {
  return now.slice(read.length).some((event) => event.actor?.id !== ACTIONS_BOT);
}
