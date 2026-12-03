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
  const start = lines.indexOf('on:');
  const spelled = lines.filter((line) => /^["']?(on|true)["']?\s*:/.test(line));
  if (start === -1 || spelled.length !== 1)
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

const REF = /^\s+ref: \$\{\{ github\.event\.repository\.default_branch \}\}$/;
const NO_TOKEN = /^\s+persist-credentials: false$/;
/** Every line a checkout step may have. Anything else is a line this check can't vouch for. */
const KNOWN = [
  /^\s+- uses: actions\/checkout@[0-9a-f]{40}(?: # v[\d.]+)?$/,
  /^\s+with:$/,
  REF,
  NO_TOKEN,
  /^\s+path: [\w-]+$/,
  /^\s+fetch-depth: \d+$/,
];

/**
 * What is wrong with the checkouts of a workflow that runs with a pull
 * request's event and the repository's token. Each must be exactly the lines
 * this repository writes one in: the pinned action, the default branch by
 * name, no token kept, and at most where it lands and how deep. A line it
 * doesn't know, such as another ref, a repository or inputs on one line,
 * could be the one that checks out a pull request's code.
 */
export function checkoutProblems(workflow: string): string[] {
  const steps = code(workflow)
    .split(/\n(?=\s+- )/)
    .filter((step) => step.includes('actions/checkout'));
  return steps.flatMap((step, n) => {
    const lines = step.split('\n').filter((line) => line.trim() !== '');
    const once = (shape: RegExp) => lines.filter((line) => shape.test(line)).length === 1;
    return [
      ...lines
        .filter((line) => !KNOWN.some((shape) => shape.test(line)))
        .map((line) => `has a line the check doesn't know: ${line.trim()}`),
      ...(once(REF) ? [] : ['does not check out the default branch by name, once']),
      ...(once(NO_TOKEN) ? [] : ['does not keep its token out, once']),
    ].map((problem) => `checkout ${String(n + 1)} ${problem}`);
  });
}
