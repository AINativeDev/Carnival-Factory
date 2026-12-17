import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { triggersOf } from './workflow-triggers.ts';

const workflow = readFileSync(
  join(import.meta.dirname, '../.github/workflows/publish-map.yml'),
  'utf8',
);
const [build = '', deploy = ''] = workflow.split('\n  deploy:\n');

it('builds only the selected main commit, without any previous site or PR files', () => {
  expect(triggersOf(workflow)).toEqual(['workflow_dispatch']);
  expect(build).toContain("github.ref == 'refs/heads/main'");
  expect(build).toContain('ref: ${{ github.sha }}');
  expect(build).toContain('persist-credentials: false');
  expect(build).toContain('npm ci --ignore-scripts');
  expect(build).toContain('path: dist');
  expect(build).not.toMatch(/: write|gh-pages|download-artifact|gh run download/);
});

it('checks the current main and its full CI before deploying on a fresh runner', () => {
  expect(deploy).toContain('needs: map');
  expect(deploy).toContain('name: github-pages');
  expect(deploy).toContain('git/ref/heads/main');
  expect(deploy).toContain('ci.yml/runs?branch=main&head_sha=$GITHUB_SHA');
  expect(deploy).toContain('.event == "push" or .event == "workflow_dispatch"');
  expect(deploy).toContain('.conclusion == "success"');
  expect(deploy).toContain('uses: actions/deploy-pages@');
  expect(deploy).not.toMatch(/checkout|npm |contents: write/);
});
