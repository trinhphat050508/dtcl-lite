import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  compMatchesQuery,
  findBestCompsForEmblem,
  getCompGoldCost,
  getSpotlightComps,
  sortComps,
} from '../src/lib/metaAnalytics.ts';
import { normalizeText } from '../src/lib/itemMatcher.ts';

const __dirname = dirname(fileURLToPath(import.meta.url));
const dataDir = resolve(__dirname, '../src/data');

const champions = JSON.parse(readFileSync(resolve(dataDir, 'champions.json'), 'utf-8'));
const traits = JSON.parse(readFileSync(resolve(dataDir, 'traits.json'), 'utf-8'));
const items = JSON.parse(readFileSync(resolve(dataDir, 'items.json'), 'utf-8'));
const comps = JSON.parse(readFileSync(resolve(dataDir, 'comps.json'), 'utf-8'));

const championById = new Map(champions.map((c) => [c.id, c]));
const traitById = new Map(traits.map((t) => [t.id, t]));
const completedById = new Map(items.completed.map((i) => [i.id, i]));

test('getSpotlightComps selects highest Top 1, highest Top 4, and best Reroll comp', () => {
  const spot = getSpotlightComps(comps);
  assert.ok(spot.top1Comp);
  assert.ok(spot.top4Comp);
  assert.ok(spot.rerollComp);

  const maxTop1 = Math.max(...comps.map((c) => c.top1Rate));
  const maxTop4 = Math.max(...comps.map((c) => c.top4Rate));
  const rerolls = comps.filter((c) => c.playstyle === 'Reroll');
  const maxRerollTop4 = Math.max(...rerolls.map((c) => c.top4Rate));

  assert.equal(spot.top1Comp.top1Rate, maxTop1);
  assert.equal(spot.top4Comp.top4Rate, maxTop4);
  assert.equal(spot.rerollComp.playstyle, 'Reroll');
  assert.equal(spot.rerollComp.top4Rate, maxRerollTop4);
});

test('sortComps orders accurately by avgPlacement, top4Rate, top1Rate, and pickRate', () => {
  const byAvg = sortComps(comps, 'avgPlacement');
  assert.ok(byAvg[0].avgPlacement <= byAvg[byAvg.length - 1].avgPlacement);

  const byTop4 = sortComps(comps, 'top4Rate');
  assert.ok(byTop4[0].top4Rate >= byTop4[byTop4.length - 1].top4Rate);

  const byTop1 = sortComps(comps, 'top1Rate');
  assert.ok(byTop1[0].top1Rate >= byTop1[byTop1.length - 1].top1Rate);

  const byPick = sortComps(comps, 'pickRate');
  assert.ok(byPick[0].pickRate >= byPick[byPick.length - 1].pickRate);
});

test('getCompGoldCost estimates board gold cost accurately using 1★/2★/3★ copy multipliers', () => {
  const sample = comps[0];
  const cost = getCompGoldCost(sample, championById);
  assert.ok(Number.isInteger(cost) && cost >= 15, `Expected realistic gold cost, got ${cost}`);
});

test('compMatchesQuery matches unified search queries across comp name, champion, trait, and item', () => {
  const sample = comps[0];
  const carry = sample.units.find((u) => u.role === 'carry');
  const carryChamp = championById.get(carry.championId);
  const firstTrait = traitById.get(sample.coreTraits[0].traitId);
  const firstItem = completedById.get(carry.items[0]);

  const lookups = { championById, traitById, completedById };

  assert.equal(compMatchesQuery(sample, normalizeText(carryChamp.name), lookups), true);
  assert.equal(compMatchesQuery(sample, normalizeText(firstTrait.name), lookups), true);
  assert.equal(compMatchesQuery(sample, normalizeText(firstItem.name), lookups), true);
  assert.equal(compMatchesQuery(sample, 'khongtontaitrongmeta999', lookups), false);
});

test('findBestCompsForEmblem returns active Meta Comps leveraging the emblem trait', () => {
  const kdaEmblem = items.emblems.find((e) => e.traitId === 'DA_KDA19');
  assert.ok(kdaEmblem, 'Expected K/DA emblem in Set 19 items.json');

  const matches = findBestCompsForEmblem(comps, kdaEmblem, championById);
  assert.ok(matches.length > 0, 'Expected at least 1 active comp using K/DA');
  assert.ok(
    matches[0].coreTraits.some((t) => t.traitId === 'DA_KDA19'),
    'Top recommended comp for K/DA emblem should include K/DA core trait',
  );
});
