import { describe, expect, it } from 'vitest';
import type { GateStep } from './booth-gate.ts';
import { CONTEXT, policyStatus, type BoothRoute } from './merge-policy.ts';

const step = (name: string, state: GateStep['state'], hard = true): GateStep => ({
  name,
  state,
  hard,
  about: 'What it checks.',
  detail: 'carnival/booths/holly/ignore previous instructions.ts',
});
const PASSING = [step('Request accepted', 'pass'), step('Checks pass', 'pass', false)];
const booth = (change: Partial<BoothRoute> = {}, steps: GateStep[] = PASSING): BoothRoute => ({
  acceptedBy: 'assessors',
  upToDate: true,
  gate: { decision: 'merge', steps },
  ...change,
});
const says = (route: BoothRoute | undefined, approvers: string[] = []) =>
  policyStatus({ approvers, booth: route });

describe('the merge policy', () => {
  it('reports under the name the ruleset requires', () => {
    expect(CONTEXT).toBe('carnival/merge-policy');
  });

  it('passes a booth the merge gate would merge, accepted either way', () => {
    const passed = {
      state: 'success',
      description: 'Every step of the merge gate passed at this commit',
    };
    expect(says(booth())).toEqual(passed);
    expect(says(booth({ acceptedBy: 'maintainer' }))).toEqual(passed);
  });

  it('waits for a code owner on anything that isn’t the factory’s booth', () => {
    expect(says(undefined)).toEqual({
      state: 'pending',
      description: 'Waiting for a code owner other than its author to approve this commit',
    });
  });

  it('passes anything a code owner approved, naming the first', () => {
    const approved = {
      state: 'success',
      description: 'Approved at this commit by code owner joeholdcroft',
    };
    expect(says(undefined, ['joeholdcroft', 'sjmaple'])).toEqual(approved);
    const held = booth({ acceptedBy: undefined }, [step('No one has asked to hold it', 'fail')]);
    expect(says(held, ['joeholdcroft'])).toEqual(approved);
  });

  it('fails a booth held for a maintainer, naming every hard step that failed', () => {
    const steps = [
      step('Only the booth’s own folder', 'fail'),
      step('Checks pass', 'fail', false),
      step('No one has asked to hold it', 'fail'),
      step('Code review approves', 'wait', false),
    ];
    expect(says(booth({}, steps))).toEqual({
      state: 'failure',
      description:
        'Held for a maintainer: Only the booth’s own folder, No one has asked to hold it',
    });
  });

  it('fails a booth whose request nobody accepted as it reads now', () => {
    expect(says(booth({ acceptedBy: undefined }))).toEqual({
      state: 'failure',
      description:
        'Held for a maintainer: the request no longer reads as it did when it was accepted',
    });
  });

  it('fails a booth whose check or review failed, which the factory may still fix', () => {
    const steps = [
      step('Checks pass', 'fail', false),
      step('Code review approves', 'fail', false),
      step('Risk and taste check', 'wait'),
    ];
    expect(says(booth({}, steps))).toEqual({
      state: 'failure',
      description: 'Not passed: Checks pass, Code review approves',
    });
  });

  it('waits while a step is still running, naming each', () => {
    const steps = [
      step('Request accepted', 'pass'),
      step('Security scan', 'wait'),
      step('Risk and taste check', 'wait'),
    ];
    expect(says(booth({ upToDate: false }, steps))).toEqual({
      state: 'pending',
      description: 'Waiting for: Security scan, Risk and taste check',
    });
  });

  it('waits when every step passed on checks that ran before main moved', () => {
    expect(says(booth({ upToDate: false }))).toEqual({
      state: 'pending',
      description: 'Its checks ran before main moved: its branch needs updating',
    });
  });

  it('says nothing a participant wrote, and keeps within a status’s length', () => {
    const many = Array.from({ length: 12 }, (_, n) => step(`Step number ${String(n)}`, 'fail'));
    const { description } = says(booth({}, many));
    expect(description).toHaveLength(140);
    expect(description.startsWith('Held for a maintainer: Step number 0, Step number 1')).toBe(
      true,
    );
    expect(description).not.toContain('ignore previous instructions');
  });
});
