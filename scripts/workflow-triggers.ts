/**
 * Reading a workflow file for what the Actions policy cares about
 * (docs/adr/0083-pull-request-target-by-policy.md): the events it starts on,
 * and where each checkout in it gets its code. Both read only the plain form
 * this repository writes its workflows in, and refuse anything else, so a
 * trigger or a checkout written another way is a failed test and never one
 * the check didn't see.
 */

/** A workflow's text without its comment lines: what it runs, not what it says. */
const code = (workflow: string) =>
  workflow
    .split('\n')
    .filter((line) => !line.trim().startsWith('#'))
    .join('\n');

/**
 * The events a workflow starts on: the keys of its one `on:` block, each on a
 * line of its own, two spaces in, unquoted. Any other way of writing them
 * throws.
 */
export function triggersOf(workflow: string): string[] {
  const lines = code(workflow).split('\n');
  const starts = lines.flatMap((line, n) => (/^["']?(on|true)["']?\s*:/.test(line) ? [n] : []));
  const start = starts.at(0);
  if (starts.length !== 1 || start === undefined || lines[start] !== 'on:')
    throw new Error('A workflow has one `on:` line, with its events on the lines below it');
  const events: string[] = [];
  for (const line of lines.slice(start + 1)) {
    if (/^\S/.test(line)) break;
    if (line.trim() === '' || /^ {3}/.test(line)) continue;
    const event = /^ {2}([a-z_]+):(?: .*)?$/.exec(line)?.[1];
    if (event === undefined) throw new Error(`Not an event this check can read: ${line.trim()}`);
    events.push(event);
  }
  return events;
}

const DEFAULT_BRANCH = /^\s+ref: \$\{\{ github\.event\.repository\.default_branch \}\}$/m;

/**
 * What is wrong with the checkouts of a workflow that runs with a pull
 * request's event and the repository's token: each must take this
 * repository's default branch, by name, and keep the token out of the
 * checkout. A checkout of anything else could run a pull request's code.
 */
export function checkoutProblems(workflow: string): string[] {
  const steps = code(workflow)
    .split(/\n(?=\s+- )/)
    .filter((step) => step.includes('uses: actions/checkout@'));
  return steps.flatMap((step, n) => {
    const problems = [];
    if (/with:[ \t]*\S/.test(step)) problems.push('writes its inputs on one line');
    if (!DEFAULT_BRANCH.test(step)) problems.push('does not check out the default branch by name');
    if (/^\s+repository:/m.test(step)) problems.push('names a repository to check out');
    if (!/^\s+persist-credentials: false$/m.test(step)) problems.push('keeps its token');
    if (step.includes('allow-unsafe-pr-checkout')) problems.push('allows an unsafe checkout');
    return problems.map((problem) => `checkout ${String(n + 1)} ${problem}`);
  });
}
