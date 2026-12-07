import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * The reviewer's model is pinned (docs/adr/0088-the-reviewers-model-is-pinned.md):
 * named in the repository, and from a different maker than the models that
 * write the code it reviews.
 */
const read = (file: string): string => readFileSync(join(import.meta.dirname, '..', file), 'utf8');
const review = read('.tessl-code-review.yml');
const named = (key: string): string | undefined =>
  new RegExp(`^${key}: (\\S+)$`, 'm').exec(review)?.[1];
/** A model's maker, as its id starts: claude-opus-5-5 is claude's, gpt-6.1-sol gpt's. */
const maker = (model: string | undefined): string | undefined => model?.split('-')[0];

const factory = JSON.parse(read('tessl.json')) as {
  actions: Partial<Record<string, { model: string }>>;
};
const BUILDERS = ['implement-booth', 'implement-level', 'implement', 'shepherd'];
/** The actions that judge what a builder made (docs/adr/0089-the-risk-check-on-another-makers-model.md). */
const REVIEWERS = ['assess-booth-risk'];

describe("the code reviewer's model", () => {
  it.each(['model', 'supervisorModel'])('is named in the review file: %s', (key) => {
    expect(named(key)).toMatch(/^[a-z]+-[a-z0-9.-]+$/);
  });

  it.each(BUILDERS)('comes from another maker than the model that writes code: %s', (action) => {
    const builder = maker(factory.actions[action]?.model);
    expect(builder).toBeDefined();
    expect(maker(named('model'))).not.toBe(builder);
    expect(maker(named('supervisorModel'))).not.toBe(builder);
  });
});

describe('an action that reviews a builder’s work', () => {
  const pairs = REVIEWERS.flatMap((reviewer) => BUILDERS.map((builder) => [reviewer, builder]));

  it.each(pairs)('%s runs on another maker’s model than %s', (reviewer, builder) => {
    const reviews = maker(factory.actions[reviewer]?.model);
    expect(reviews).toBeDefined();
    expect(reviews).not.toBe(maker(factory.actions[builder]?.model));
  });
});
