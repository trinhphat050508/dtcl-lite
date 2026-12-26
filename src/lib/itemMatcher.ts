import type { Comp, CompletedItem } from './types';

export type ComponentCounts = Record<string, number>;

export interface CompMatchResult {
  comp: Comp;
  score: number;
  matchedItems: {
    itemId: string;
    championId: string;
    role: 'carry' | 'tank' | 'support';
  }[];
  uniqueMatchedItemIds: string[];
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
  if (craftableItemIds.size === 0) return [];

  const tierBonus: Record<Comp['tier'], number> = { S: 0.6, A: 0.3, B: 0 };
  const roleWeight: Record<'carry' | 'tank' | 'support', number> = {
    carry: 3,
    tank: 2,
    support: 1,
  };

  const results: CompMatchResult[] = [];

  for (const comp of comps) {
    const matchedItems: CompMatchResult['matchedItems'] = [];
    const uniqueIds = new Set<string>();
    let score = 0;

    for (const unit of comp.units) {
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
          score += roleWeight[unit.role];
        }
      }
    }

    if (matchedItems.length > 0) {
      results.push({
        comp,
        score: Number((score + tierBonus[comp.tier]).toFixed(2)),
        matchedItems,
        uniqueMatchedItemIds: [...uniqueIds],
      });
    }
  }

  return results.sort((a, b) => b.score - a.score || b.matchedItems.length - a.matchedItems.length);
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
  const tierPriority: Record<Comp['tier'], number> = { S: 0, A: 1, B: 2 };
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
