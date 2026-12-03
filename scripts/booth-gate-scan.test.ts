/**
 * The merge gate's security scan step: it passes on Snyk's success, waits
 * while that is pending or not there yet, and a finding sends the pull request
 * to a person (docs/adr/0081-the-gate-waits-for-the-security-scan.md).
 */
import { describe, expect, it } from 'vitest';
import { evaluateGate, type GateFacts } from './booth-gate.ts';

const green: GateFacts = {
  owner: 'elf',
  accepted: true,
  changedFiles: ['carnival/booths/elf/booth.ts'],
  codeProblems: [],
  textFindings: [],
  checks: { check: 'success', ownership: 'success', build: 'success', smoke: 'success' },
  scan: 'success',
  review: 'approved',
  risk: 'low-risk',
  labels: [],
};
const step = (name: string, change: Partial<GateFacts>) =>
  evaluateGate({ ...green, ...change }).steps.find((s) => s.name === name);

describe('the security scan step', () => {
  it.each([
    ['success', 'pass', undefined],
    ['pending', 'wait', undefined],
    ['missing', 'wait', undefined],
    ['failure', 'fail', 'Snyk found a new issue in this change’s code.'],
    ['error', 'fail', 'Snyk’s scan did not finish, so nothing is known about this change’s code.'],
  ] as const)('reads the security scan %s as %s', (scan, state, detail) => {
    expect(step('Security scan', { scan })).toEqual({
      name: 'Security scan',
      about: 'Snyk scans the change’s code and finds no new issue in it.',
      state,
      hard: true,
      detail,
    });
  });

  it('sends a pull request to a person when the security scan finds something, and waits while it runs', () => {
    expect(evaluateGate({ ...green, scan: 'failure' }).decision).toBe('human');
    expect(evaluateGate({ ...green, scan: 'error' }).decision).toBe('human');
    expect(evaluateGate({ ...green, scan: 'pending' }).decision).toBe('wait');
    expect(evaluateGate({ ...green, scan: 'missing' }).decision).toBe('wait');
  });
});
