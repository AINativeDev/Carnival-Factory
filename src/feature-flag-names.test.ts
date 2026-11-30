import { describe, expect, it } from 'vitest';
import { readFeatureFlags } from './feature-flag-names';

describe('readFeatureFlags', () => {
  it('switches every feature flag off when the build names none', () => {
    expect(readFeatureFlags(undefined)).toEqual({ levels: false });
    expect(readFeatureFlags('')).toEqual({ levels: false });
  });

  it('switches on the flags a comma-separated list names, and ignores names it does not know', () => {
    expect(readFeatureFlags(' levels ,snowball')).toEqual({ levels: true });
    expect(readFeatureFlags('snowball')).toEqual({ levels: false });
  });
});
