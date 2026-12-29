import test from 'node:test';
import assert from 'node:assert/strict';
import { compareComps } from '../src/lib/compCompare.ts';
import { getCompAugmentTags, getMetaFreshness } from '../src/lib/metaFreshness.ts';

test('compareComps detects shared champions, shared items, shared traits, and calculates pivot score', () => {
  const compA = {
    id: 'comp-a',
    name: 'Pentakill Mordekaiser',
    tier: 'S',
    difficulty: 'Trung bình',
    playstyle: 'Fast 8',
    coreTraits: [
      { traitId: 'DA_Pentakill19', count: 7 },
      { traitId: 'DA_Juggernaut19', count: 2 },
    ],
    units: [
      { championId: 'DA_Mordekaiser19', role: 'carry', items: ['DA_Bloodthirster', 'DA_TitansResolve'], pos: [0, 3] },
      { championId: 'DA_Yorick19', role: 'tank', items: ['DA_WarmogsArmor', 'DA_GargoyleStoneplate'], pos: [0, 4] },
      { championId: 'DA_Olaf19', role: 'support', items: [], pos: [0, 1] },
      { championId: 'DA_Karthus19', role: 'carry', items: ['DA_SpearOfShojin'], pos: [3, 6] },
    ],
    notes: { early: 'E', mid: 'M', late: 'L' },
  };

  const compB = {
    id: 'comp-b',
    name: 'Juggernaut Ashe',
    tier: 'A',
    difficulty: 'Dễ',
    playstyle: 'Tempo',
    coreTraits: [
      { traitId: 'DA_Juggernaut19', count: 4 },
      { traitId: 'DA_Swiftstriker19', count: 2 },
    ],
    units: [
      { championId: 'DA_Yorick19', role: 'tank', items: ['DA_WarmogsArmor'], pos: [0, 2] },
      { championId: 'DA_Olaf19', role: 'support', items: [], pos: [0, 5] },
      { championId: 'DA_Braum19', role: 'tank', items: ['DA_GargoyleStoneplate'], pos: [0, 3] },
      { championId: 'DA_Ashe19', role: 'carry', items: ['DA_GuinsoosRageblade'], pos: [3, 6] },
    ],
    notes: { early: 'E', mid: 'M', late: 'L' },
  };

  const diff = compareComps(compA, compB);

  assert.deepEqual(
    diff.sharedChampions.map((u) => u.championId).sort(),
    ['DA_Olaf19', 'DA_Yorick19'],
  );
  assert.deepEqual([...diff.sharedItemIds].sort(), ['DA_GargoyleStoneplate', 'DA_WarmogsArmor']);
  assert.deepEqual(diff.sharedTraitIds, ['DA_Juggernaut19']);
  assert.ok(diff.pivotScore > 50 && diff.pivotScore <= 100);
});

test('getMetaFreshness formats Vietnamese relative times and flags stale data older than 48 hours', () => {
  const now = Date.parse('2026-12-29T12:00:00.000Z');

  const recent = getMetaFreshness('2026-12-29T09:00:00.000Z', now);
  assert.equal(recent.isStale, false);
  assert.equal(recent.label, 'Cập nhật 3 giờ trước');

  const oneDay = getMetaFreshness('2026-12-28T06:00:00.000Z', now);
  assert.equal(oneDay.isStale, false);
  assert.equal(oneDay.label, 'Cập nhật 1 ngày trước');

  const stale = getMetaFreshness('2026-12-26T10:00:00.000Z', now);
  assert.equal(stale.isStale, true);
  assert.equal(stale.label, 'Cập nhật 3 ngày trước');
});

test('getCompAugmentTags preserves explicit tags and falls back safely when omitted', () => {
  assert.deepEqual(
    getCompAugmentTags({ playstyle: 'Fast 8', difficulty: 'Trung bình', augmentTags: ['Kinh tế', 'Giao tranh'] }),
    ['Kinh tế', 'Giao tranh'],
  );
  assert.deepEqual(
    getCompAugmentTags({ playstyle: 'Reroll', difficulty: 'Dễ' }),
    ['Kinh tế', 'Trang bị'],
  );
  assert.deepEqual(
    getCompAugmentTags({ playstyle: 'Tempo', difficulty: 'Trung bình' }),
    ['Giao tranh', 'Trang bị'],
  );
});
