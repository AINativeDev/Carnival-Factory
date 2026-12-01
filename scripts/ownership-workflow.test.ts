import { describe, expect, it } from 'vitest';
import { filedByOurWorkflow } from './ownership';

/**
 * A ticket one of this repository's own workflows filed and handed to the
 * factory may change any file, as a maintainer's may (ADR 0076).
 */
describe('filedByOurWorkflow', () => {
  const actions = { login: 'github-actions[bot]', id: 41898282, isBot: true };
  const tessl = (id: number) => ({ event: 'labeled', label: { name: 'tessl' }, actor: { id } });

  it('counts an issue GitHub Actions wrote and last handed over itself', () => {
    expect(filedByOurWorkflow(actions, [tessl(70908), tessl(41898282)])).toBe(true);
  });

  it('ignores one someone else last handed over, or another label', () => {
    expect(filedByOurWorkflow(actions, [tessl(41898282), tessl(42)])).toBe(false);
    expect(
      filedByOurWorkflow(actions, [
        { event: 'labeled', label: { name: 'x' }, actor: { id: 41898282 } },
      ]),
    ).toBe(false);
    expect(filedByOurWorkflow(actions, [])).toBe(false);
  });

  it('ignores an issue any other account wrote, even a bot taking the same login', () => {
    expect(filedByOurWorkflow({ ...actions, id: 3 }, [tessl(41898282)])).toBe(false);
    expect(filedByOurWorkflow({ ...actions, isBot: false }, [tessl(41898282)])).toBe(false);
  });
});
