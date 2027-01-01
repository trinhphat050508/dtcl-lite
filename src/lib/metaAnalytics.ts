import type { Champion, Comp, CompletedItem, CompSortKey, EmblemItem, Tier, Trait } from './types';

function normalizeText(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

export const TIER_ORDER: Record<Tier, number> = {
  'S+': 0,
  S: 1,
  A: 2,
  B: 3,
};

export interface SpotlightComps {
  top1Comp: Comp | null;
  top4Comp: Comp | null;
  rerollComp: Comp | null;
}

/**
 * Selects the 3 Spotlight Strip cards from the active Meta Comps list:
 * - Highest Top 1 rate
 * - Highest Top 4 rate
 * - Best Reroll comp (highest Top 4 rate among Reroll playstyle)
 */
export function getSpotlightComps(comps: readonly Comp[]): SpotlightComps {
  if (comps.length === 0) {
    return { top1Comp: null, top4Comp: null, rerollComp: null };
  }

  const byTop1 = [...comps].sort(
    (a, b) => b.top1Rate - a.top1Rate || a.avgPlacement - b.avgPlacement,
  );
  const byTop4 = [...comps].sort(
    (a, b) => b.top4Rate - a.top4Rate || a.avgPlacement - b.avgPlacement,
  );
  const rerolls = comps
    .filter((c) => c.playstyle === 'Reroll')
    .sort((a, b) => b.top4Rate - a.top4Rate || a.avgPlacement - b.avgPlacement);

  return {
    top1Comp: byTop1[0] ?? null,
    top4Comp: byTop4[0] ?? null,
    rerollComp: rerolls[0] ?? null,
  };
}

/**
 * Estimates total gold cost of a final comp board:
 * 3★ = cost × 9, 2★ = cost × 3, 1★/unspecified = cost × 1.
 */
export function getCompGoldCost(
  comp: Comp,
  championById: ReadonlyMap<string, Champion>,
): number {
  let total = 0;
  for (const unit of comp.units) {
    const champ = championById.get(unit.championId);
    if (!champ) continue;
    const copies = unit.starLevel === 3 ? 9 : unit.starLevel === 2 ? 3 : 1;
    total += champ.cost * copies;
  }
  return total;
}

/**
 * Sorts Meta Comps by the chosen metric (avgPlacement ascending, others descending).
 */
export function sortComps(comps: readonly Comp[], sortKey: CompSortKey): Comp[] {
  return [...comps].sort((a, b) => {
    switch (sortKey) {
      case 'top4Rate':
        return b.top4Rate - a.top4Rate || a.avgPlacement - b.avgPlacement;
      case 'top1Rate':
        return b.top1Rate - a.top1Rate || a.avgPlacement - b.avgPlacement;
      case 'pickRate':
        return b.pickRate - a.pickRate || a.avgPlacement - b.avgPlacement;
      case 'avgPlacement':
      default:
        return a.avgPlacement - b.avgPlacement || TIER_ORDER[a.tier] - TIER_ORDER[b.tier];
    }
  });
}

/**
 * Unified search matcher: checks comp name, active traits, unit champion names, and BiS items.
 */
export function compMatchesQuery(
  comp: Comp,
  normalizedQuery: string,
  lookups: {
    championById: ReadonlyMap<string, Champion>;
    traitById: ReadonlyMap<string, Trait>;
    completedById: ReadonlyMap<string, CompletedItem>;
  },
): boolean {
  if (!normalizedQuery) return true;
  if (normalizeText(comp.name).includes(normalizedQuery)) return true;
  if (normalizeText(comp.playstyle).includes(normalizedQuery)) return true;

  for (const ct of comp.coreTraits) {
    const tr = lookups.traitById.get(ct.traitId);
    if (tr && normalizeText(tr.name).includes(normalizedQuery)) return true;
  }

  for (const u of comp.units) {
    const ch = lookups.championById.get(u.championId);
    if (ch && normalizeText(ch.name).includes(normalizedQuery)) return true;
    for (const itemId of u.items) {
      const item = lookups.completedById.get(itemId);
      if (item && normalizeText(item.name).includes(normalizedQuery)) return true;
    }
  }

  return false;
}

/**
 * Finds the best active Meta Comps that leverage a given Trait Emblem.
 */
export function findBestCompsForEmblem(
  comps: readonly Comp[],
  emblem: EmblemItem,
  championById: ReadonlyMap<string, Champion>,
): Comp[] {
  const directMatches: Comp[] = [];
  const secondaryMatches: Comp[] = [];

  for (const comp of comps) {
    if (comp.coreTraits.some((ct) => ct.traitId === emblem.traitId)) {
      directMatches.push(comp);
      continue;
    }
    const unitHasTrait = comp.units.some((u) => {
      const ch = championById.get(u.championId);
      return ch ? ch.traits.includes(emblem.traitId) : false;
    });
    if (unitHasTrait) {
      secondaryMatches.push(comp);
    }
  }

  directMatches.sort((a, b) => a.avgPlacement - b.avgPlacement || b.top4Rate - a.top4Rate);
  secondaryMatches.sort((a, b) => a.avgPlacement - b.avgPlacement || b.top4Rate - a.top4Rate);

  return [...directMatches, ...secondaryMatches].slice(0, 4);
}
