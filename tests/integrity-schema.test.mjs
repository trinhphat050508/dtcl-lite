import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateFullDataset } from '../scripts/lib/schema.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const dataDir = resolve(__dirname, '../src/data');

function loadData(name) {
  return JSON.parse(readFileSync(resolve(dataDir, name), 'utf-8'));
}

test('Production src/data/*.json passes full schema and cross-reference integrity check', () => {
  const dataset = {
    metaVersion: loadData('meta_version.json'),
    champions: loadData('champions.json'),
    traits: loadData('traits.json'),
    items: loadData('items.json'),
    comps: loadData('comps.json'),
  };

  const result = validateFullDataset(dataset);
  assert.equal(result.valid, true, `Schema/integrity errors:\n${result.errors.join('\n')}`);

  // Verify complete 8-component crafting table (8 * 9 / 2 = 36 unique recipes) + active-set emblems
  assert.equal(dataset.items.components.length, 8);
  assert.equal(dataset.items.completed.length, 36);
  assert.ok(Array.isArray(dataset.items.emblems) && dataset.items.emblems.length > 0);

  const pairs = new Set(dataset.items.completed.map((i) => [...i.recipe].sort().join('+')));
  assert.equal(pairs.size, 36, 'All 36 component pairs must be unique');

  // Verify no duplicate tile coordinates and valid 4 stats inside every comp
  for (const comp of dataset.comps) {
    const tiles = new Set(comp.units.map((u) => `${u.pos[0]}-${u.pos[1]}`));
    assert.equal(tiles.size, comp.units.length, `Duplicate board position in comp ${comp.id}`);
    assert.equal(typeof comp.avgPlacement, 'number');
    assert.equal(typeof comp.pickRate, 'number');
    assert.equal(typeof comp.top1Rate, 'number');
    assert.equal(typeof comp.top4Rate, 'number');
  }
});
