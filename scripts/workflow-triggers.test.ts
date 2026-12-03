import { describe, expect, it } from 'vitest';
import { checkoutProblems, triggersOf } from './workflow-triggers.ts';

const workflow = (on: string, rest = 'jobs:\n  one:\n    runs-on: ubuntu-latest\n') =>
  `name: A workflow\n\n# What it is for.\n${on}\n${rest}`;

describe('triggersOf', () => {
  it('reads each event of the `on:` block, whatever is under it', () => {
    const on = [
      'on:',
      '  pull_request_target:',
      '    types: [opened, edited]',
      '  # A comment between two events.',
      '  push:',
      '    branches: [main]',
      '',
      '  schedule:',
      "    - cron: '7 * * * *'",
      '  ',
      '  workflow_dispatch:    {}',
    ].join('\n');
    expect(triggersOf(workflow(on))).toEqual([
      'pull_request_target',
      'push',
      'schedule',
      'workflow_dispatch',
    ]);
  });

  it('stops at the end of the block, and reads no event out of a job', () => {
    const jobs = 'jobs:\n  release:\n    runs-on: ubuntu-latest\n';
    expect(triggersOf(workflow('on:\n  push:', jobs))).toEqual(['push']);
    expect(triggersOf('on:\n  push:')).toEqual(['push']);
  });

  it.each([
    ['a quoted event', "on:\n  push:\n  'release':\n    types: [published]"],
    ['a double-quoted event', 'on:\n  "pull_request_target": {}\n  workflow_dispatch:'],
    ['an event with a hyphen or a capital', 'on:\n  Pull-Request:'],
    ['an event one space in', 'on:\n push:'],
    ['an event after a tab', 'on:\n\tpush:'],
    ['an event after a tab and two spaces', 'on:\n\t  push:'],
    ['a key with no colon', 'on:\n  push'],
    ['a value hard against its colon', 'on:\n  push:x'],
  ])('refuses %s', (_what, on) => {
    expect(() => triggersOf(workflow(on))).toThrow(/^Not an event this check can read: /);
  });

  it('says which line it could not read, without its indent', () => {
    expect(() => triggersOf(workflow("on:\n  'release':"))).toThrow(
      new Error("Not an event this check can read: 'release':"),
    );
  });

  it.each([
    ['events on the `on:` line', 'on: [push, pull_request_target]'],
    ['one event on the `on:` line', 'on: push'],
    ['a comment on the `on:` line', 'on: # why'],
    ['a quoted `on`', "'on':\n  push:"],
    ['a double-quoted `on`', '"on":\n  push:'],
    ['`true` for `on`', 'true:\n  push:'],
    ['two `on:` blocks', 'on:\n  push:\non:\n  pull_request_target:'],
    ['a second block under a quoted `on`', "on:\n  push:\n'on':\n  pull_request_target:"],
    ['a second block under a double-quoted `on`', 'on:\n  push:\n"on":\n  pull_request_target:'],
    ['a second block under `on` and a space', 'on:\n  push:\non :\n  pull_request_target:'],
    ['a second block under `true`', 'on:\n  push:\ntrue:\n  pull_request_target:'],
    ['no `on:` at all', 'name: nothing'],
  ])('refuses %s', (_what, on) => {
    expect(() => triggersOf(workflow(on))).toThrow(/^A workflow has one `on:` line/);
  });
});

/** A job with one checkout step, its inputs as given. */
const checkout = (...inputs: string[]) =>
  [
    'jobs:',
    '  one:',
    '    steps:',
    '      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1',
    '        with:',
    ...inputs.map((input) => `          ${input}`),
    '      - run: node scripts/check.ts',
  ].join('\n');
const REF = 'ref: ${{ github.event.repository.default_branch }}';
const NO_TOKEN = 'persist-credentials: false';

describe('checkoutProblems', () => {
  it('finds nothing wrong with a checkout of the default branch that keeps no token', () => {
    expect(checkoutProblems(checkout('# Keep the token out.', NO_TOKEN, REF))).toEqual([]);
    expect(checkoutProblems(checkout(REF, NO_TOKEN))).toEqual([]);
    expect(checkoutProblems('jobs:\n  one:\n    steps:\n      - run: echo no checkout')).toEqual(
      [],
    );
  });

  it.each([
    ['no ref at all', [NO_TOKEN], 'does not check out the default branch by name'],
    [
      'the pull request’s commit',
      [NO_TOKEN, 'ref: ${{ github.event.pull_request.head.sha }}'],
      'does not check out the default branch by name',
    ],
    [
      'more after the default branch’s name',
      [NO_TOKEN, `${REF}-x`],
      'does not check out the default branch by name',
    ],
    [
      'another repository’s default branch',
      [NO_TOKEN, REF, 'repository: ${{ github.event.pull_request.head.repo.full_name }}'],
      'names a repository to check out',
    ],
    ['a token left in the checkout', [REF], 'keeps its token'],
    ['a token kept on purpose', [REF, 'persist-credentials: true'], 'keeps its token'],
    ['a token kept by a value that only starts as false', [REF, `${NO_TOKEN}y`], 'keeps its token'],
    [
      'a token kept, whatever a comment beside it says',
      [REF, `x: 1 ${NO_TOKEN}`],
      'keeps its token',
    ],
    [
      'the unsafe checkout switched on',
      [REF, NO_TOKEN, 'allow-unsafe-pr-checkout: true'],
      'allows an unsafe checkout',
    ],
  ])('finds %s', (_what, inputs, problem) => {
    expect(checkoutProblems(checkout(...inputs))).toEqual([`checkout 1 ${problem}`]);
  });

  it('takes a step’s name for no input of its checkout', () => {
    const named = [
      'jobs:',
      '  one:',
      '    steps:',
      '      - name: Check out the repository: main’s own',
      '        uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1',
      '        with:',
      `          ${NO_TOKEN}`,
      `          ${REF}`,
    ].join('\n');
    expect(checkoutProblems(named)).toEqual([]);
  });

  it('refuses inputs hard against `with:` too', () => {
    const tight = `jobs:\n  one:\n    steps:\n      - uses: actions/checkout@abc\n        with:{${NO_TOKEN}}`;
    expect(checkoutProblems(tight)[0]).toBe('checkout 1 writes its inputs on one line');
  });

  it('refuses inputs written on one line, where the other checks can’t read them', () => {
    const inline = [
      'jobs:',
      '  one:',
      '    steps:',
      '      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1',
      "        with: {persist-credentials: false, ref: '${{ github.event.pull_request.head.sha }}'}",
    ].join('\n');
    expect(checkoutProblems(inline)).toEqual([
      'checkout 1 writes its inputs on one line',
      'checkout 1 does not check out the default branch by name',
      'checkout 1 keeps its token',
    ]);
  });

  it('checks every checkout, each by its place, and takes a step’s inputs for no other step', () => {
    const two = `${checkout(NO_TOKEN, REF)}\n      - name: Again\n        uses: actions/checkout@abc\n        with:\n          ${NO_TOKEN}\n      - run: echo ${REF}`;
    expect(checkoutProblems(two)).toEqual([
      'checkout 2 does not check out the default branch by name',
    ]);
  });
});
