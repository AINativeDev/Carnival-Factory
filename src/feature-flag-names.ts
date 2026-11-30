/**
 * The feature flags: unfinished parts of the site the live build keeps hidden
 * until they're ready, with their code kept (docs/adr/0046-launch-behind-feature-flags.md).
 * Plain functions with no build-time constants, so the smoke tests read the
 * same list the page does.
 */

/** Every feature flag: participants' levels (docs/adr/0071-remove-switched-off-features.md). */
const FEATURE_FLAG_NAMES = ['levels'] as const;

export type FeatureFlag = (typeof FEATURE_FLAG_NAMES)[number];

/** Which feature flags are on. */
export type FeatureFlags = Record<FeatureFlag, boolean>;

/**
 * Reads the build's `FEATURE_FLAGS` setting, such as `levels`: the flags it
 * names are on, every other one is off, and a name it doesn't know is ignored.
 */
export function readFeatureFlags(list: string | undefined): FeatureFlags {
  // Stryker disable next-line StringLiteral: any text no flag is named reads the same as none
  const named = list ?? '';
  const on = new Set(named.split(',').map((name) => name.trim()));
  const flags = {} as FeatureFlags;
  for (const name of FEATURE_FLAG_NAMES) flags[name] = on.has(name);
  return flags;
}
