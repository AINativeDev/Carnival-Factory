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

const USES = '- uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1';
/** A job whose first step is a checkout with these lines under it, then a step that runs. */
const job = (uses: string, ...below: string[]) =>
  [
    'jobs:',
    '  one:',
    '    steps:',
    `      ${uses}`,
    ...below.map((line) => `        ${line}`),
    '      - run: node scripts/check.ts',
  ].join('\n');
/** That job with a checkout's inputs as given. */
const checkout = (...inputs: string[]) =>
  job(USES, 'with:', ...inputs.map((input) => `  ${input}`));
const REF = 'ref: ${{ github.event.repository.default_branch }}';
const NO_TOKEN = 'persist-credentials: false';
const NO_REF = 'checkout 1 does not check out the default branch by name, once';
const TOKEN = 'checkout 1 does not keep its token out, once';
const unknown = (line: string) => `checkout 1 has a line the check doesn't know: ${line}`;

describe('checkoutProblems', () => {
  it('finds nothing wrong with a checkout of the default branch that keeps no token', () => {
    expect(checkoutProblems(checkout('# Keep the token out.', NO_TOKEN, REF))).toEqual([]);
    expect(checkoutProblems(checkout(REF, '', NO_TOKEN, 'path: main', 'fetch-depth: 0'))).toEqual(
      [],
    );
    const bare = '- uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1';
    expect(checkoutProblems(job(bare, 'with:', `  ${REF}`, `  ${NO_TOKEN}`))).toEqual([]);
    expect(checkoutProblems('jobs:\n  one:\n    steps:\n      - run: echo no checkout')).toEqual(
      [],
    );
  });

  it('wants the default branch by name, once', () => {
    const head = 'ref: ${{ github.event.pull_request.head.sha }}';
    expect(checkoutProblems(checkout(NO_TOKEN))).toEqual([NO_REF]);
    expect(checkoutProblems(checkout(NO_TOKEN, head))).toEqual([unknown(head), NO_REF]);
    expect(checkoutProblems(checkout(NO_TOKEN, `${REF}-x`))).toEqual([unknown(`${REF}-x`), NO_REF]);
    expect(checkoutProblems(checkout(NO_TOKEN, REF, REF))).toEqual([NO_REF]);
  });

  it('wants the token kept out, once', () => {
    const kept = 'persist-credentials: true';
    expect(checkoutProblems(checkout(REF))).toEqual([TOKEN]);
    expect(checkoutProblems(checkout(REF, kept))).toEqual([unknown(kept), TOKEN]);
    expect(checkoutProblems(checkout(REF, `${NO_TOKEN}y`))).toEqual([
      unknown(`${NO_TOKEN}y`),
      TOKEN,
    ]);
    expect(checkoutProblems(checkout(REF, NO_TOKEN, NO_TOKEN))).toEqual([TOKEN]);
  });

  it('is not fooled by the right line somewhere else in the step', () => {
    const head = 'ref: ${{ github.event.pull_request.head.sha }}';
    const decoy = job(USES, 'env:', `  ${REF}`, 'with:', `  ${head}`, `  ${NO_TOKEN}`);
    expect(checkoutProblems(decoy)).toEqual([unknown('env:'), unknown(head)]);
    const scalar = job(
      USES,
      'env:',
      '  NOTE: |',
      `    ${REF}`,
      `    ${NO_TOKEN}`,
      'with:',
      `  ${head}`,
    );
    expect(checkoutProblems(scalar)).toContain(unknown(head));
    const aside = `x: ${REF}`;
    expect(checkoutProblems(checkout(NO_TOKEN, aside))).toEqual([unknown(aside), NO_REF]);
    const beside = `x: ${NO_TOKEN}`;
    expect(checkoutProblems(checkout(REF, beside))).toEqual([unknown(beside), TOKEN]);
  });

  it.each([
    'repository: ${{ github.event.pull_request.head.repo.full_name }}',
    'allow-unsafe-pr-checkout: true',
    'path: ../elsewhere',
    'path: main other',
    'x: path: main',
    'fetch-depth: all',
    'fetch-depth: 0 1',
    'x: fetch-depth: 0',
    'token: ${{ secrets.OTHER }}',
  ])('refuses the input %j', (input) => {
    expect(checkoutProblems(checkout(REF, NO_TOKEN, input))).toEqual([unknown(input)]);
  });

  it.each([
    ['inputs on one line', job(USES, `with: {${NO_TOKEN}, ${REF}}`), `with: {${NO_TOKEN}, ${REF}}`],
    [
      'more after `with:`',
      job(USES, 'with: &inputs', `  ${REF}`, `  ${NO_TOKEN}`),
      'with: &inputs',
    ],
    ['a key that ends in with', job(USES, 'forthwith:', `  ${REF}`, `  ${NO_TOKEN}`), 'forthwith:'],
    [
      'a name',
      job('- name: Check out', USES.slice(2), 'with:', `  ${REF}`, `  ${NO_TOKEN}`),
      '- name: Check out',
    ],
  ])('refuses %s', (_what, workflow, line) => {
    expect(checkoutProblems(workflow)).toContain(unknown(line));
  });

  it.each([
    '- uses: actions/checkout@v7',
    '- uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # latest',
    '- uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1 and more',
    '- uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1ff',
    '- uses: "actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1"',
    '- uses: someone/actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1',
    '- if: always() # - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1',
  ])('refuses the step %j', (uses) => {
    expect(checkoutProblems(job(uses, 'with:', `  ${REF}`, `  ${NO_TOKEN}`))).toEqual([
      unknown(uses),
    ]);
  });

  it('checks every checkout, each by its place, and takes a step’s inputs for no other step', () => {
    const second = ['      - uses: actions/checkout@abc', '        with:', `          ${NO_TOKEN}`];
    const two = [checkout(NO_TOKEN, REF), ...second, `      - run: echo ${REF}`].join('\n');
    expect(checkoutProblems(two)).toEqual([
      "checkout 2 has a line the check doesn't know: - uses: actions/checkout@abc",
      'checkout 2 does not check out the default branch by name, once',
    ]);
  });
});
