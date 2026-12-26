import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  canCraftRecipe,
  findBestHoldersForItem,
  getCraftableItems,
  recommendCompsForItems,
} from '../src/lib/itemMatcher.ts';

const __dirname = dirname(fileURLToPath(import.meta.url));
const dataDir = resolve(__dirname, '../src/data');

const items = JSON.parse(readFileSync(resolve(dataDir, 'items.json'), 'utf-8'));
const comps = JSON.parse(readFileSync(resolve(dataDir, 'comps.json'), 'utf-8'));

function findComponentId(suffix) {
  const found = items.components.find((c) => c.id.endsWith(suffix));
  assert.ok(found, `Missing component matching ${suffix}`);
  return found.id;
}

function findCompletedId(suffix) {
  const found = items.completed.find((i) => i.id.endsWith(suffix));
  assert.ok(found, `Missing completed item matching ${suffix}`);
  return found.id;
}

test('canCraftRecipe handles both distinct-pair and double-component recipes accurately', () => {
  const bf = findComponentId('BFSword');
  const gloves = findComponentId('SparringGloves');
  const belt = findComponentId('GiantsBelt');

  assert.equal(canCraftRecipe([bf, gloves], { [bf]: 1, [gloves]: 1 }), true);
  // Single Giant's Belt cannot craft Warmog's Armor (requires 2x)
  assert.equal(canCraftRecipe([belt, belt], { [belt]: 1 }), false);
  // Two Giant's Belts craft Warmog's Armor
  assert.equal(canCraftRecipe([belt, belt], { [belt]: 2 }), true);
});

test('getCraftableItems and recommendCompsForItems reverse-match active Set comps from selected components', () => {
  const bf = findComponentId('BFSword');
  const tear = findComponentId('TearOfTheGoddess');
  const gloves = findComponentId('SparringGloves');

  const shojin = findCompletedId('SpearOfShojin');
  const ie = findCompletedId('InfinityEdge');
  const warmog = findCompletedId('WarmogsArmor');

  const craftable = getCraftableItems(items.completed, {
    [bf]: 1,
    [tear]: 1,
    [gloves]: 1,
  });
  const craftableIds = new Set(craftable.map((i) => i.id));

  assert.equal(craftableIds.has(shojin), true);
  assert.equal(craftableIds.has(ie), true);
  assert.equal(craftableIds.has(warmog), false);

  const recommended = recommendCompsForItems(comps, craftableIds);
  assert.ok(recommended.length > 0, 'Should recommend matching active-set meta comps');
  assert.ok(recommended[0].score > 0);
});

test('findBestHoldersForItem lists Carry holders before Tank/Support holders', () => {
  const ie = findCompletedId('InfinityEdge');
  const holders = findBestHoldersForItem(comps, ie);
  assert.ok(holders.length >= 2);
  assert.equal(holders[0].role, 'carry');
});
