import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  canCraftRecipe,
  findBestHoldersForItem,
  getCraftableItems,
  recommendCompsCombined,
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
  assert.equal(canCraftRecipe([belt, belt], { [belt]: 1 }), false);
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

test('recommendCompsCombined ranks comps matching both champions and BiS items highest with Vietnamese reason labels', () => {
  const targetComp = comps[0];
  const carryUnits = targetComp.units.filter((u) => u.role === 'carry');
  const tankUnits = targetComp.units.filter((u) => u.role === 'tank');
  assert.ok(carryUnits.length >= 1 && tankUnits.length >= 1);

  const selectedChamps = [carryUnits[0].championId, tankUnits[0].championId];
  const craftableItemIds = new Set(carryUnits[0].items.slice(0, 2));

  const combined = recommendCompsCombined(comps, craftableItemIds, selectedChamps);
  assert.ok(combined.length > 0);
  assert.equal(combined[0].comp.id, targetComp.id, 'Comp matching both 2 champions and 2 BiS items must rank #1');
  assert.equal(combined[0].matchedChampions.length, 2);
  assert.equal(combined[0].uniqueMatchedItemIds.length, craftableItemIds.size);
  assert.match(combined[0].reasonLabel, /Khớp 2 tướng/);
  assert.match(combined[0].reasonLabel, /đồ chuẩn/);

  // Champion-only recommendation works even with 0 craftable items
  const champsOnly = recommendCompsCombined(comps, new Set(), selectedChamps);
  assert.equal(champsOnly[0].comp.id, targetComp.id);
  assert.equal(champsOnly[0].reasonLabel, 'Khớp 2 tướng');
});

test('findBestHoldersForItem lists Carry holders before Tank/Support holders', () => {
  const ie = findCompletedId('InfinityEdge');
  const holders = findBestHoldersForItem(comps, ie);
  assert.ok(holders.length >= 2);
  assert.equal(holders[0].role, 'carry');
});
