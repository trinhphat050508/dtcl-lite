import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { runMetaUpdate } from '../scripts/update-meta.mjs';
import { extractActiveSet } from '../scripts/lib/cdragon.mjs';
import { reconcileMetaUpdate } from '../scripts/lib/integrity.mjs';
import { validateFullDataset } from '../scripts/lib/schema.mjs';

function writeJson(dir, name, data) {
  writeFileSync(join(dir, name), JSON.stringify(data, null, 2), 'utf-8');
}

function readJson(dir, name) {
  return JSON.parse(readFileSync(join(dir, name), 'utf-8'));
}

test('Set transition (Set 13 -> Set 14) completely purges all old champions, traits, items, and comps on disk', async () => {
  const tempDir = mkdtempSync(join(tmpdir(), 'dtcl-set-purge-'));

  try {
    // 1. Seed temp data directory with old Set 13 data
    writeJson(tempDir, 'meta_version.json', {
      setNumber: 13,
      setName: 'Bước Vào Arcane',
      patchVersion: '15.5',
      updatedAt: '2026-03-01T00:00:00.000Z',
    });
    writeJson(tempDir, 'traits.json', [
      { id: 'TFT13_Rebel', name: 'Nổi Loạn', breakpoints: [3, 5, 7] },
    ]);
    writeJson(tempDir, 'champions.json', [
      { id: 'TFT13_Jinx', name: 'Jinx', cost: 5, traits: ['TFT13_Rebel'] },
      { id: 'TFT13_Illaoi', name: 'Illaoi', cost: 4, traits: ['TFT13_Rebel'] },
      { id: 'TFT13_Zoe', name: 'Zoe', cost: 4, traits: ['TFT13_Rebel'] },
      { id: 'TFT13_Ezreal', name: 'Ezreal', cost: 3, traits: ['TFT13_Rebel'] },
    ]);
    writeJson(tempDir, 'items.json', {
      components: [
        { id: 'TFT_Item_BFSword', name: 'Kiếm B.F.', shortName: 'Kiếm', stat: '+10% SMCK' },
        { id: 'TFT_Item_OldSet13Component', name: 'Mảnh Cũ', shortName: 'Cũ', stat: '+1' },
      ],
      completed: [
        {
          id: 'TFT13_OldSetItem',
          name: 'Đồ Mùa 13',
          recipe: ['TFT_Item_BFSword', 'TFT_Item_OldSet13Component'],
          summary: 'Chỉ có ở mùa 13.',
          tags: ['Cũ'],
        },
      ],
    });
    writeJson(tempDir, 'comps.json', [
      {
        id: 'rebel-set13',
        name: 'Nổi Loạn Mùa 13',
        tier: 'S',
        difficulty: 'Dễ',
        playstyle: 'Fast 8',
        coreTraits: [{ traitId: 'TFT13_Rebel', count: 5 }],
        units: [
          { championId: 'TFT13_Jinx', role: 'carry', items: ['TFT13_OldSetItem'], pos: [3, 6] },
          { championId: 'TFT13_Illaoi', role: 'tank', items: [], pos: [0, 3] },
          { championId: 'TFT13_Zoe', role: 'carry', items: [], pos: [3, 1] },
          { championId: 'TFT13_Ezreal', role: 'support', items: [], pos: [3, 0] },
        ],
        notes: { early: 'A', mid: 'B', late: 'C' },
      },
    ]);

    // 2. Simulate CommunityDragon releasing Set 14 (without Riot API key)
    const set14Payload = {
      metaVersion: {
        setNumber: 14,
        setName: 'Thành Phố Công Nghệ',
        patchVersion: '16.1',
        updatedAt: '2026-04-01T00:00:00.000Z',
      },
      traits: [
        { id: 'TFT14_Cyberboss', name: 'Trùm Công Nghệ', breakpoints: [2, 3, 4] },
        { id: 'TFT14_Vanguard', name: 'Tiên Phong', breakpoints: [2, 4, 6] },
      ],
      champions: [
        { id: 'TFT14_Kobuko', name: 'Kobuko', cost: 5, traits: ['TFT14_Cyberboss'] },
        { id: 'TFT14_Veigar', name: 'Veigar', cost: 2, traits: ['TFT14_Cyberboss'] },
        { id: 'TFT14_Ziggs', name: 'Ziggs', cost: 4, traits: ['TFT14_Cyberboss'] },
        { id: 'TFT14_Leona', name: 'Leona', cost: 4, traits: ['TFT14_Vanguard'] },
      ],
      items: {
        components: [
          { id: 'TFT_Item_BFSword', name: 'Kiếm B.F.', shortName: 'Kiếm', stat: '+10% SMCK' },
          { id: 'TFT_Item_RecurveBow', name: 'Cung Gỗ', shortName: 'Cung', stat: '+10% Tốc đánh' },
        ],
        completed: [
          {
            id: 'TFT_Item_MadredsBloodrazor',
            name: 'Diệt Khổng Lồ',
            recipe: ['TFT_Item_BFSword', 'TFT_Item_RecurveBow'],
            summary: 'Gây thêm sát thương lên mục tiêu nhiều máu.',
            tags: ['STVL'],
          },
        ],
      },
    };

    const result = await runMetaUpdate({
      dataDir: tempDir,
      fetchStaticSet: async () => set14Payload,
      fetchRiotComps: async () => null,
    });

    // 3. Verify hard purge on disk
    assert.equal(result.purgedOldSet, true);

    const diskMeta = readJson(tempDir, 'meta_version.json');
    const diskChampions = readJson(tempDir, 'champions.json');
    const diskTraits = readJson(tempDir, 'traits.json');
    const diskItems = readJson(tempDir, 'items.json');
    const diskComps = readJson(tempDir, 'comps.json');

    assert.equal(diskMeta.setNumber, 14);
    assert.equal(diskMeta.patchVersion, '16.1');

    // Zero Set 13 champions, traits, items, or comps may survive
    assert.equal(
      diskChampions.some((c) => c.id.startsWith('TFT13_')),
      false,
      'Old Set 13 champions must be completely purged',
    );
    assert.equal(
      diskTraits.some((t) => t.id.startsWith('TFT13_')),
      false,
      'Old Set 13 traits must be completely purged',
    );
    assert.equal(
      diskItems.completed.some((i) => i.id === 'TFT13_OldSetItem'),
      false,
      'Old Set 13 items must be completely purged',
    );
    assert.deepEqual(
      diskComps,
      [],
      'Old Set 13 comps must be completely wiped when transitioning to Set 14 without new Riot comps',
    );

    const validation = validateFullDataset({
      metaVersion: diskMeta,
      champions: diskChampions,
      traits: diskTraits,
      items: diskItems,
      comps: diskComps,
    });
    assert.equal(validation.valid, true, validation.errors.join('; '));
  } finally {
    rmSync(tempDir, { recursive: true, force: true });
  }
});

test('Same-set patch update preserves valid comps while stripping ghost champions/items removed in the new patch', () => {
  const prevMeta = {
    setNumber: 13,
    setName: 'Bước Vào Arcane',
    patchVersion: '15.5',
    updatedAt: '2026-03-01T00:00:00.000Z',
  };
  const nextMeta = { ...prevMeta, patchVersion: '15.6' };

  const nextTraits = [{ id: 'TFT13_Rebel', name: 'Nổi Loạn', breakpoints: [3, 5, 7] }];
  const nextChampions = [
    { id: 'TFT13_Jinx', name: 'Jinx', cost: 5, traits: ['TFT13_Rebel'] },
    { id: 'TFT13_Illaoi', name: 'Illaoi', cost: 4, traits: ['TFT13_Rebel'] },
    { id: 'TFT13_Zoe', name: 'Zoe', cost: 4, traits: ['TFT13_Rebel'] },
    { id: 'TFT13_Ezreal', name: 'Ezreal', cost: 3, traits: ['TFT13_Rebel'] },
  ];
  const nextItems = {
    components: [
      { id: 'TFT_Item_BFSword', name: 'Kiếm B.F.', shortName: 'Kiếm', stat: '+10% SMCK' },
      { id: 'TFT_Item_SparringGloves', name: 'Găng Đấu Tập', shortName: 'Găng', stat: '+20% Chí mạng' },
    ],
    completed: [
      {
        id: 'TFT_Item_InfinityEdge',
        name: 'Vô Cực Kiếm',
        recipe: ['TFT_Item_BFSword', 'TFT_Item_SparringGloves'],
        summary: 'Chí mạng kỹ năng.',
        tags: ['STVL'],
      },
    ],
  };

  // Existing same-set comp contains 1 ghost champion and 1 removed item
  const existingComps = [
    {
      id: 'rebel-valid',
      name: 'Nổi Loạn',
      tier: 'S',
      difficulty: 'Dễ',
      playstyle: 'Fast 8',
      coreTraits: [
        { traitId: 'TFT13_Rebel', count: 5 },
        { traitId: 'TFT13_GhostTrait', count: 2 },
      ],
      units: [
        {
          championId: 'TFT13_Jinx',
          role: 'carry',
          items: ['TFT_Item_InfinityEdge', 'TFT_Item_DeletedItem'],
          pos: [3, 6],
        },
        { championId: 'TFT13_Illaoi', role: 'tank', items: [], pos: [0, 3] },
        { championId: 'TFT13_Zoe', role: 'carry', items: [], pos: [3, 1] },
        { championId: 'TFT13_Ezreal', role: 'support', items: [], pos: [3, 0] },
        { championId: 'TFT12_GhostChamp', role: 'support', items: [], pos: [0, 0] },
      ],
      notes: { early: 'A', mid: 'B', late: 'C' },
    },
  ];

  const result = reconcileMetaUpdate({
    prevMeta,
    nextMeta,
    nextChampions,
    nextTraits,
    nextItems,
    existingComps,
    riotComps: null,
  });

  assert.equal(result.purgedOldSet, false);
  assert.equal(result.comps.length, 1);
  assert.equal(result.report.removedGhostUnits, 1);
  assert.equal(result.report.removedGhostItems, 1);
  assert.equal(result.report.removedGhostTraits, 1);
  assert.deepEqual(
    result.comps[0].units.map((u) => u.championId),
    ['TFT13_Jinx', 'TFT13_Illaoi', 'TFT13_Zoe', 'TFT13_Ezreal'],
  );
  assert.deepEqual(result.comps[0].units[0].items, ['TFT_Item_InfinityEdge']);
});

test('extractActiveSet deduplicates dual DA_Component_* and TFT_Item_* namespaces to strictly 8 components and 36 recipes', () => {
  const keys = [
    'BFSword',
    'RecurveBow',
    'NeedlesslyLargeRod',
    'TearOfTheGoddess',
    'ChainVest',
    'NegatronCloak',
    'GiantsBelt',
    'SparringGloves',
  ];

  // Build mock CDragon global items containing BOTH DA_Component_* and legacy TFT_Item_* (16 components + 72 completed)
  const items = [];
  for (const k of keys) {
    items.push({ apiName: `DA_Component_${k}`, name: k });
    items.push({ apiName: `TFT_Item_${k}`, name: k });
  }
  for (let i = 0; i < keys.length; i += 1) {
    for (let j = i; j < keys.length; j += 1) {
      items.push({
        apiName: `DA_Item_${i}_${j}`,
        name: `DA Item ${i}_${j}`,
        composition: [`DA_Component_${keys[i]}`, `DA_Component_${keys[j]}`],
        desc: 'Test item',
      });
      items.push({
        apiName: `TFT_Item_Legacy_${i}_${j}`,
        name: `Legacy Item ${i}_${j}`,
        composition: [`TFT_Item_${keys[i]}`, `TFT_Item_${keys[j]}`],
        desc: 'Legacy item',
      });
    }
  }

  const champions = Array.from({ length: 20 }, (_, idx) => ({
    apiName: `DA_Champ${idx}_19`,
    name: `Champ ${idx}`,
    cost: (idx % 5) + 1,
    traits: ['DA_Trait19'],
  }));

  const extracted = extractActiveSet(
    {
      setData: [
        {
          number: 19,
          name: 'Set19',
          mutator: 'TFTSet19',
          traits: [{ apiName: 'DA_Trait19', name: 'K/DA', effects: [{ minUnits: 3 }] }],
          champions,
        },
      ],
      items,
    },
    '19.2',
  );

  assert.equal(extracted.items.components.length, 8);
  assert.equal(extracted.items.completed.length, 36);
  assert.equal(
    extracted.items.components.every((c) => c.id.startsWith('DA_Component_')),
    true,
  );
});
