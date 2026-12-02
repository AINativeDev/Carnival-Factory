/**
 * How the merge gate reads the security scan
 * (docs/adr/0081-the-gate-waits-for-the-security-scan.md): where its step
 * stands and what it says. A finding and a scan that broke both hold the booth
 * for a person, but they are different errands, so each says which it is.
 */

/** A scan's state: as a check's, or `error` when the scanner itself could not finish. */
export type ScanState = 'success' | 'failure' | 'error' | 'pending' | 'missing';

const DETAIL: Partial<Record<ScanState, string>> = {
  failure: 'Snyk found a new issue in this change’s code.',
  error: 'Snyk’s scan did not finish, so nothing is known about this change’s code.',
};

/** The security scan step's state and detail, as the gate's `add` takes them. */
export function scanStep(scan: ScanState): ['pass' | 'wait' | 'fail', string | undefined] {
  const state =
    scan === 'success' ? 'pass' : scan === 'failure' || scan === 'error' ? 'fail' : 'wait';
  return [state, DETAIL[scan]];
}
