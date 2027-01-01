import type { Comp, CompletedItem } from './types';

export type ComponentCounts = Record<string, number>;

export interface CompMatchResult {
  comp: Comp;
  score: number;
  matchedChampions: {
    championId: string;
    role: 'carry' | 'tank' | 'support';
  }[];
  matchedItems: {
    itemId: string;
    championId: string;
    role: 'carry' | 'tank' | 'support';
  }[];
  uniqueMatchedItemIds: string[];
  reasonLabel: string;
}

export interface ItemUsageEntry {
  comp: Comp;
  championId: string;
  role: 'carry' | 'tank' | 'support';
}

/**
 * Strip Vietnamese diacritics for fast, forgiving search matching.
 */
export function normalizeText(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

/**
 * Checks whether a 2-component recipe can be crafted from the currently owned component counts.
 */
export function canCraftRecipe(
  recipe: readonly [string, string],
  owned: ComponentCounts,
): boolean {
  const [a, b] = recipe;
  if (a === b) {
    return (owned[a] ?? 0) >= 2;
  }
  return (owned[a] ?? 0) >= 1 && (owned[b] ?? 0) >= 1;
}

/**
 * Returns all completed items craftable from the player's currently selected components.
 */
export function getCraftableItems(
  completedItems: readonly CompletedItem[],
  owned: ComponentCounts,
): CompletedItem[] {
  const totalSelected = Object.values(owned).reduce((sum, n) => sum + n, 0);
  if (totalSelected < 2) return [];
  return completedItems.filter((item) => canCraftRecipe(item.recipe, owned));
}

/**
 * Reverse-matches craftable items against Meta Comps, weighting Carry BiS highest,
 * then Tank BiS, then Support items, and breaks ties by Comp Tier.
 */
export function recommendCompsForItems(
  comps: readonly Comp[],
  craftableItemIds: ReadonlySet<string>,
): CompMatchResult[] {
  return recommendCompsCombined(comps, craftableItemIds, []);
}

/**
 * Combined direction finder: scores & ranks Meta Comps by BOTH owned champions (1-3)
 * and craftable completed items, returning a concise Vietnamese match reason label.
 */
export function recommendCompsCombined(
  comps: readonly Comp[],
  craftableItemIds: ReadonlySet<string>,
  selectedChampionIds: readonly string[],
): CompMatchResult[] {
  const champSet = new Set(selectedChampionIds);
  if (craftableItemIds.size === 0 && champSet.size === 0) return [];

  const tierBonus: Record<Comp['tier'], number> = { 'S+': 0.9, S: 0.6, A: 0.3, B: 0 };
  const itemRoleWeight: Record<'carry' | 'tank' | 'support', number> = {
    carry: 3,
    tank: 2,
    support: 1,
  };
  const champRoleWeight: Record<'carry' | 'tank' | 'support', number> = {
    carry: 5,
    tank: 3.5,
    support: 2,
  };

  const results: CompMatchResult[] = [];

  for (const comp of comps) {
    const matchedChampions: CompMatchResult['matchedChampions'] = [];
    const matchedItems: CompMatchResult['matchedItems'] = [];
    const uniqueIds = new Set<string>();
    let score = 0;

    for (const unit of comp.units) {
      if (champSet.has(unit.championId)) {
        matchedChampions.push({ championId: unit.championId, role: unit.role });
        score += champRoleWeight[unit.role];
      }

      const seenOnUnit = new Set<string>();
      for (const itemId of unit.items) {
        if (craftableItemIds.has(itemId) && !seenOnUnit.has(itemId)) {
          seenOnUnit.add(itemId);
          uniqueIds.add(itemId);
          matchedItems.push({
            itemId,
            championId: unit.championId,
            role: unit.role,
          });
          score += itemRoleWeight[unit.role];
        }
      }
    }

    if (matchedChampions.length > 0 || matchedItems.length > 0) {
      // Synergy bonus when both board units and craftable items align with the same comp
      if (matchedChampions.length > 0 && matchedItems.length > 0) {
        score += 2.5;
      }

      const parts: string[] = [];
      if (matchedChampions.length > 0) {
        parts.push(`Khớp ${matchedChampions.length} tướng`);
      }
      if (uniqueIds.size > 0) {
        parts.push(`${uniqueIds.size} đồ chuẩn`);
      }

      results.push({
        comp,
        score: Number((score + tierBonus[comp.tier]).toFixed(2)),
        matchedChampions,
        matchedItems,
        uniqueMatchedItemIds: [...uniqueIds],
        reasonLabel: parts.join(' • '),
      });
    }
  }

  return results.sort(
    (a, b) =>
      b.score - a.score ||
      b.matchedChampions.length - a.matchedChampions.length ||
      b.uniqueMatchedItemIds.length - a.uniqueMatchedItemIds.length,
  );
}

/**
 * Finds all current champions & comps that use a specific completed item.
 */
export function findBestHoldersForItem(
  comps: readonly Comp[],
  itemId: string,
): ItemUsageEntry[] {
  const rolePriority: Record<'carry' | 'tank' | 'support', number> = {
    carry: 0,
    tank: 1,
    support: 2,
  };
  const tierPriority: Record<Comp['tier'], number> = { 'S+': 0, S: 1, A: 2, B: 3 };
  const entries: ItemUsageEntry[] = [];

  for (const comp of comps) {
    for (const unit of comp.units) {
      if (unit.items.includes(itemId)) {
        entries.push({
          comp,
          championId: unit.championId,
          role: unit.role,
        });
      }
    }
  }

  return entries.sort(
    (a, b) =>
      rolePriority[a.role] - rolePriority[b.role] ||
      tierPriority[a.comp.tier] - tierPriority[b.comp.tier],
  );
}
