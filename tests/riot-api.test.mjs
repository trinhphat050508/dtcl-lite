import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildCompsFromMatches,
  evaluateMatchEligibility,
  resolveRiotRouting,
} from '../scripts/lib/riot-api.mjs';
import { reconcileMetaUpdate } from '../scripts/lib/integrity.mjs';
import { validateFullDataset } from '../scripts/lib/schema.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const dataDir = resolve(__dirname, '../src/data');

const metaVersion = JSON.parse(readFileSync(resolve(dataDir, 'meta_version.json'), 'utf-8'));
const champions = JSON.parse(readFileSync(resolve(dataDir, 'champions.json'), 'utf-8'));
const traits = JSON.parse(readFileSync(resolve(dataDir, 'traits.json'), 'utf-8'));
const items = JSON.parse(readFileSync(resolve(dataDir, 'items.json'), 'utf-8'));

test('resolveRiotRouting pairs platform and regional routing hosts accurately', () => {
  assert.deepEqual(resolveRiotRouting('vn2', 'sea'), { platform: 'vn2', region: 'sea' });
  assert.deepEqual(resolveRiotRouting('kr', ''), { platform: 'kr', region: 'asia' });
  assert.deepEqual(resolveRiotRouting('na1', undefined), { platform: 'na1', region: 'americas' });
  assert.deepEqual(resolveRiotRouting('euw1', undefined), { platform: 'euw1', region: 'europe' });
  // Auto-corrects mismatched region for known platform
  assert.deepEqual(resolveRiotRouting('kr', 'sea'), { platform: 'kr', region: 'asia' });
});

test('evaluateMatchEligibility accepts Set 19 standard matches even when game_version uses LoL build 16.24', () => {
  const validSet19 = {
    tft_set_number: 19,
    tft_set_core_name: 'TFTSet19',
    queue_id: 1100,
    tft_game_type: 'standard',
    game_version: 'Linux Version 16.24.8469498 (Dec 2026)',
  };
  assert.deepEqual(evaluateMatchEligibility(validSet19, 19), { eligible: true, reason: null });

  const oldSet = { ...validSet19, tft_set_number: 18, tft_set_core_name: 'TFTSet18' };
  assert.deepEqual(evaluateMatchEligibility(oldSet, 19), { eligible: false, reason: 'wrongSet' });

  const doubleUp = { ...validSet19, queue_id: 1160, tft_game_type: 'pairs' };
  assert.deepEqual(evaluateMatchEligibility(doubleUp, 19), {
    eligible: false,
    reason: 'nonStandardQueue',
  });
});

test('buildCompsFromMatches aggregates Set 19 matches with cross-prefix item IDs into valid Tier S/A/B comps', () => {
  const sampleMatches = [
    {
      tft_set_number: 19,
      queue_id: 1100,
      tft_game_type: 'standard',
      participants: [
        {
          placement: 1,
          traits: [
            { name: 'DA_Pentakill19', num_units: 7, tier_current: 3 },
            { name: 'DA_Choreographer19', num_units: 2, tier_current: 1 },
          ],
          units: [
            { character_id: 'DA_Mordekaiser19', tier: 2, itemNames: ['TFT_Item_Bloodthirster', 'DA_TitansResolve'] },
            { character_id: 'DA_Yorick19', tier: 2, itemNames: ['TFT_Item_WarmogsArmor', 'DA_GargoyleStoneplate'] },
            { character_id: 'DA_Karthus19', tier: 2, itemNames: ['DA_SpearOfShojin'] },
            { character_id: 'DA_Thresh19', tier: 2, itemNames: [] },
            { character_id: 'DA_Olaf19', tier: 2, itemNames: [] },
            { character_id: 'DA_Gnar19', tier: 2, itemNames: [] },
          ],
        },
        {
          placement: 2,
          traits: [
            { name: 'DA_KDA19', num_units: 7, tier_current: 3 },
            { name: 'DA_Bodyguard19', num_units: 2, tier_current: 1 },
          ],
          units: [
            { character_id: 'DA_19_Ahri', tier: 2, itemNames: ['DA_BlueBuff', 'DA_JeweledGauntlet'] },
            { character_id: 'DA_Leona19', tier: 2, itemNames: ['DA_WarmogsArmor', 'DA_IonicSpark'] },
            { character_id: 'DA_AkaliKDA19', tier: 2, itemNames: ['TFT_Item_InfinityEdge'] },
            { character_id: 'DA_Kaisa19', tier: 2, itemNames: [] },
            { character_id: 'DA_Neeko19', tier: 2, itemNames: [] },
          ],
        },
      ],
    },
    {
      tft_set_number: 19,
      queue_id: 1100,
      tft_game_type: 'standard',
      participants: [
        {
          placement: 2,
          traits: [
            { name: 'DA_Pentakill19', num_units: 5, tier_current: 2 },
            { name: 'DA_Choreographer19', num_units: 2, tier_current: 1 },
          ],
          units: [
            { character_id: 'DA_Mordekaiser19', tier: 2, itemNames: ['DA_Bloodthirster', 'DA_Crownguard'] },
            { character_id: 'DA_Yorick19', tier: 2, itemNames: ['DA_WarmogsArmor'] },
            { character_id: 'DA_Karthus19', tier: 2, itemNames: ['DA_JeweledGauntlet'] },
            { character_id: 'DA_Thresh19', tier: 2, itemNames: [] },
            { character_id: 'DA_Viego19', tier: 2, itemNames: [] },
          ],
        },
      ],
    },
  ];

  const { comps, stats } = buildCompsFromMatches(sampleMatches, {
    champions,
    traits,
    completedItems: items.completed,
    minClusterSize: 2,
    maxComps: 24,
  });

  assert.equal(stats.top4Boards, 3);
  assert.ok(comps.length >= 2, 'Should build comps from both frequent clusters and strong top-2 fallback');

  // Verify generated comps pass integrity reconciliation & full schema validation
  const reconciled = reconcileMetaUpdate({
    prevMeta: metaVersion,
    nextMeta: metaVersion,
    nextChampions: champions,
    nextTraits: traits,
    nextItems: items,
    existingComps: [],
    riotComps: comps,
  });
  const validation = validateFullDataset(reconciled);
  assert.equal(validation.valid, true, validation.errors.join('; '));
  assert.equal(reconciled.comps[0].units[0].items.includes('DA_Bloodthirster'), true);
});
