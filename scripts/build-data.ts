/**
 * The data a build bakes into the page, so the page never has to ask the
 * network for it (docs/adr/0009-no-network-from-the-page.md). The craft
 * badges and the squares' names come from the repository itself, so every
 * build has them.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { craftOf } from './craft/craft.ts';
import { readSquare, squareFolders } from './craft/check-square.ts';
import { readSquareInfo } from './share-pages.ts';

/**
 * Each square's craft badges (docs/adr/0029-booth-craft.md), by `booth/<login>`,
 * `attraction/<id>` or `level/<login>/<id>`, the way the visit panel looks
 * squares up.
 */
export function squareCraft(root: string): Record<string, string[]> {
  const craft: Record<string, string[]> = {};
  for (const folder of squareFolders(root)) {
    // squareFolders gives only these three shapes of folder, so the key is a rename of it.
    // Stryker disable Regex: every folder starts with carnival/, so no anchor can change a key.
    const key = folder
      .replace(/^carnival\/levels\/([^/]+)\/squares\//, 'level/$1/')
      .replace(/^carnival\/booths\//, 'booth/')
      .replace(/^carnival\/attractions\//, 'attraction/');
    // Stryker restore Regex
    craft[key] = craftOf(readSquare(join(root, folder))).badges;
  }
  return craft;
}

/**
 * Every square's name, read from its source as the share pages read it, so the
 * Booths panel can search and sort them before their frames have opened.
 */
export function squareNames(root: string): Record<string, string> {
  const names: Record<string, string> = {};
  for (const kind of ['booth', 'attraction'] as const) {
    const dir = join(root, 'carnival', `${kind}s`);
    for (const id of readdirSync(dir)) {
      const file = join(dir, id, `${kind}.ts`);
      if (!existsSync(file)) continue;
      const name = readSquareInfo(readFileSync(file, 'utf8'), id).name;
      if (name) names[`${kind}/${id}`] = name.slice(0, 80);
    }
  }
  return names;
}
