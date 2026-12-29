import type { Comp, UnitRole } from './types';

export interface SharedUnitInfo {
  championId: string;
  roleA: UnitRole;
  roleB: UnitRole;
}

export interface CompComparisonResult {
  compA: Comp;
  compB: Comp;
  sharedChampions: SharedUnitInfo[];
  sharedChampionIdSet: Set<string>;
  onlyAChampionIds: string[];
  onlyBChampionIds: string[];
  sharedItemIds: string[];
  sharedItemIdSet: Set<string>;
  onlyAItemIds: string[];
  onlyBItemIds: string[];
  sharedTraitIds: string[];
  pivotScore: number;
}

function collectUniqueItems(comp: Comp): string[] {
  const seen = new Set<string>();
  for (const u of comp.units) {
    for (const itemId of u.items) {
      seen.add(itemId);
    }
  }
  return [...seen];
}

/**
 * Compares two Meta Comps for pivoting: highlights shared champions, shared items,
 * shared core traits, and calculates an intuitive 0-100 pivot smoothness score.
 */
export function compareComps(compA: Comp, compB: Comp): CompComparisonResult {
  const unitsA = new Map(compA.units.map((u) => [u.championId, u.role]));
  const unitsB = new Map(compB.units.map((u) => [u.championId, u.role]));

  const sharedChampions: SharedUnitInfo[] = [];
  const onlyAChampionIds: string[] = [];
  const onlyBChampionIds: string[] = [];

  for (const [champId, roleA] of unitsA.entries()) {
    const roleB = unitsB.get(champId);
    if (roleB !== undefined) {
      sharedChampions.push({ championId: champId, roleA, roleB });
    } else {
      onlyAChampionIds.push(champId);
    }
  }
  for (const champId of unitsB.keys()) {
    if (!unitsA.has(champId)) {
      onlyBChampionIds.push(champId);
    }
  }

  const itemsA = collectUniqueItems(compA);
  const itemsB = collectUniqueItems(compB);
  const itemSetA = new Set(itemsA);
  const itemSetB = new Set(itemsB);

  const sharedItemIds = itemsA.filter((id) => itemSetB.has(id));
  const onlyAItemIds = itemsA.filter((id) => !itemSetB.has(id));
  const onlyBItemIds = itemsB.filter((id) => !itemSetA.has(id));

  const traitsB = new Set(compB.coreTraits.map((t) => t.traitId));
  const sharedTraitIds = compA.coreTraits
    .map((t) => t.traitId)
    .filter((id) => traitsB.has(id));

  const minUnits = Math.max(1, Math.min(unitsA.size, unitsB.size));
  const minItems = Math.max(1, Math.min(itemsA.length, itemsB.length));
  const unitOverlap = sharedChampions.length / minUnits;
  const itemOverlap = itemsA.length > 0 && itemsB.length > 0 ? sharedItemIds.length / minItems : 0;
  // Items matter slightly more for pivoting without getting item-locked (60% items, 40% units)
  const pivotScore = Math.min(100, Math.round((itemOverlap * 0.6 + unitOverlap * 0.4) * 100));

  return {
    compA,
    compB,
    sharedChampions,
    sharedChampionIdSet: new Set(sharedChampions.map((u) => u.championId)),
    onlyAChampionIds,
    onlyBChampionIds,
    sharedItemIds,
    sharedItemIdSet: new Set(sharedItemIds),
    onlyAItemIds,
    onlyBItemIds,
    sharedTraitIds,
    pivotScore,
  };
}
