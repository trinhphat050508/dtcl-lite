const VALID_AUGMENT_CATEGORIES = new Set(['Kinh tế', 'Trang bị', 'Giao tranh']);
const VALID_TIERS = new Set(['S+', 'S', 'A', 'B']);
const VALID_PLAYSTYLES = new Set(['Reroll', 'Cấp 7', 'Fast 8', 'Fast 9']);
const VALID_EMBLEM_BASES = new Set(['Spatula', 'FryingPan']);

function normalizePlaystyle(raw) {
  if (VALID_PLAYSTYLES.has(raw)) return raw;
  if (raw === 'Tempo') return 'Cấp 7';
  return 'Fast 8';
}

function inferAugmentTags(comp) {
  const existing = Array.isArray(comp?.augmentTags)
    ? [...new Set(comp.augmentTags.filter((tag) => VALID_AUGMENT_CATEGORIES.has(tag)))]
    : [];
  if (existing.length > 0) return existing;
  const playstyle = normalizePlaystyle(comp?.playstyle);
  if (playstyle === 'Fast 8' || playstyle === 'Fast 9') {
    return comp?.difficulty === 'Khó'
      ? ['Kinh tế', 'Trang bị', 'Giao tranh']
      : ['Kinh tế', 'Giao tranh'];
  }
  if (playstyle === 'Reroll') {
    return ['Kinh tế', 'Trang bị'];
  }
  return ['Giao tranh', 'Trang bị'];
}

function deduplicateById(list) {
  const map = new Map();
  for (const entry of list ?? []) {
    if (entry && typeof entry.id === 'string' && entry.id.trim()) {
      map.set(entry.id, entry);
    }
  }
  return [...map.values()];
}

function clampBoardPosition(pos, occupied) {
  const rawRow = Array.isArray(pos) && Number.isInteger(pos[0]) ? Math.min(3, Math.max(0, pos[0])) : 0;
  const rawCol = Array.isArray(pos) && Number.isInteger(pos[1]) ? Math.min(6, Math.max(0, pos[1])) : 0;

  if (!occupied.has(`${rawRow}-${rawCol}`)) {
    occupied.add(`${rawRow}-${rawCol}`);
    return [rawRow, rawCol];
  }

  for (let r = rawRow; r < 4; r += 1) {
    for (let c = 0; c < 7; c += 1) {
      if (!occupied.has(`${r}-${c}`)) {
        occupied.add(`${r}-${c}`);
        return [r, c];
      }
    }
  }
  for (let r = 0; r < 4; r += 1) {
    for (let c = 0; c < 7; c += 1) {
      if (!occupied.has(`${r}-${c}`)) {
        occupied.add(`${r}-${c}`);
        return [r, c];
      }
    }
  }
  return [rawRow, rawCol];
}

function clampNumber(val, min, max, fallback) {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

/**
 * Runs a strict Set-Change Purge + Cross-Reference Integrity Check.
 */
export function reconcileMetaUpdate({
  prevMeta,
  nextMeta,
  nextChampions,
  nextTraits,
  nextItems,
  existingComps = [],
  riotComps = null,
}) {
  const isNewSet = Boolean(prevMeta && prevMeta.setNumber !== nextMeta.setNumber);

  const report = {
    isNewSet,
    previousSet: prevMeta?.setNumber ?? null,
    activeSet: nextMeta.setNumber,
    removedChampions: 0,
    removedCompletedItems: 0,
    removedEmblems: 0,
    removedGhostUnits: 0,
    removedGhostItems: 0,
    removedGhostTraits: 0,
    removedInvalidComps: 0,
  };

  // 1. Clean traits
  const traits = deduplicateById(nextTraits).filter(
    (t) => Array.isArray(t.breakpoints) && t.breakpoints.length > 0 && t.name?.trim(),
  );
  const validTraitIds = new Set(traits.map((t) => t.id));

  // 2. Clean champions & strip non-existent trait IDs
  const rawChampions = deduplicateById(nextChampions);
  const champions = [];
  for (const ch of rawChampions) {
    if (!Number.isInteger(ch.cost) || ch.cost < 1 || ch.cost > 7 || ch.cost === 6 || !ch.name?.trim()) {
      report.removedChampions += 1;
      continue;
    }
    const cleanTraits = (ch.traits ?? []).filter((tid) => validTraitIds.has(tid));
    champions.push({
      id: ch.id,
      name: ch.name.trim(),
      cost: ch.cost,
      traits: cleanTraits,
      ...(ch.isUnlockable === true ? { isUnlockable: true } : {}),
      ...(ch.icon ? { icon: ch.icon } : {}),
    });
  }
  const validChampionIds = new Set(champions.map((c) => c.id));

  // 3. Clean items & deduplicate mixed legacy/DA component namespaces if both appear
  let components = deduplicateById(nextItems?.components ?? []);
  const hasDaComponents = components.some((c) => c.id.startsWith('DA_Component_'));
  const hasLegacyComponents = components.some((c) => c.id.startsWith('TFT_Item_'));
  if (hasDaComponents && hasLegacyComponents) {
    const preferDa = champions.some((c) => c.id.startsWith('DA_'));
    components = components.filter((c) =>
      preferDa ? c.id.startsWith('DA_Component_') : c.id.startsWith('TFT_Item_'),
    );
  }
  const validComponentIds = new Set(components.map((c) => c.id));

  const completed = [];
  const seenRecipePair = new Set();
  for (const item of deduplicateById(nextItems?.completed ?? [])) {
    if (
      Array.isArray(item.recipe) &&
      item.recipe.length === 2 &&
      validComponentIds.has(item.recipe[0]) &&
      validComponentIds.has(item.recipe[1])
    ) {
      const pairKey = [...item.recipe].sort().join('+');
      if (!seenRecipePair.has(pairKey)) {
        seenRecipePair.add(pairKey);
        completed.push(item);
      } else {
        report.removedCompletedItems += 1;
      }
    } else {
      report.removedCompletedItems += 1;
    }
  }
  const validCompletedItemIds = new Set(completed.map((i) => i.id));

  // 3b. Clean active-set emblems (purge any emblem referencing removed traits or invalid components)
  const emblems = [];
  for (const em of deduplicateById(nextItems?.emblems ?? [])) {
    if (!validTraitIds.has(em.traitId) || !em.name?.trim() || !em.summary?.trim()) {
      report.removedEmblems += 1;
      continue;
    }
    const craftable = Boolean(em.craftable);
    if (craftable && (!VALID_EMBLEM_BASES.has(em.baseItem) || !validComponentIds.has(em.componentId))) {
      report.removedEmblems += 1;
      continue;
    }
    emblems.push({
      id: em.id,
      name: em.name.trim(),
      traitId: em.traitId,
      craftable,
      ...(craftable ? { baseItem: em.baseItem, componentId: em.componentId } : {}),
      summary: em.summary.trim(),
      ...(em.icon ? { icon: em.icon } : {}),
    });
  }

  // 4. Select candidate comps (HARD PURGE on set change)
  let candidateComps;
  if (isNewSet) {
    candidateComps = Array.isArray(riotComps) ? riotComps : [];
    report.removedInvalidComps += Array.isArray(existingComps) ? existingComps.length : 0;
  } else if (Array.isArray(riotComps) && riotComps.length > 0) {
    candidateComps = riotComps;
  } else {
    candidateComps = Array.isArray(existingComps) ? existingComps : [];
  }

  // 5. Cross-reference every comp against active Set IDs
  const comps = [];
  for (const comp of candidateComps) {
    const occupied = new Set();
    const seenChamps = new Set();
    const cleanUnits = [];

    for (const unit of comp.units ?? []) {
      if (!validChampionIds.has(unit.championId) || seenChamps.has(unit.championId)) {
        report.removedGhostUnits += 1;
        continue;
      }
      seenChamps.add(unit.championId);

      const cleanItems = [];
      for (const itemId of unit.items ?? []) {
        if (validCompletedItemIds.has(itemId)) {
          cleanItems.push(itemId);
        } else {
          report.removedGhostItems += 1;
        }
      }

      cleanUnits.push({
        championId: unit.championId,
        role: unit.role === 'carry' || unit.role === 'tank' ? unit.role : 'support',
        ...(unit.starLevel === 2 || unit.starLevel === 3 ? { starLevel: unit.starLevel } : {}),
        items: cleanItems.slice(0, 3),
        pos: clampBoardPosition(unit.pos, occupied),
      });
    }

    const cleanTraits = [];
    for (const ct of comp.coreTraits ?? []) {
      if (validTraitIds.has(ct.traitId)) {
        cleanTraits.push(ct);
      } else {
        report.removedGhostTraits += 1;
      }
    }

    const hasCarry = cleanUnits.some((u) => u.role === 'carry');
    if (cleanUnits.length < 4 || !hasCarry || cleanTraits.length === 0) {
      report.removedInvalidComps += 1;
      continue;
    }

    const avgPlacement = Number(
      clampNumber(comp.avgPlacement ?? comp.avgPlace, 1, 8, 4.25).toFixed(2),
    );
    const top1Rate = Number(
      clampNumber(comp.top1Rate ?? comp.winRate, 0, 100, 14.0).toFixed(1),
    );
    const derivedTop4 = Math.min(82, Math.max(36, (6.25 - avgPlacement) * 26));
    const top4Rate = Number(clampNumber(comp.top4Rate, 0, 100, derivedTop4).toFixed(1));
    const pickRate = Number(clampNumber(comp.pickRate, 0, 100, 3.8).toFixed(1));

    const playstyle = normalizePlaystyle(comp.playstyle);
    const tier = VALID_TIERS.has(comp.tier) ? comp.tier : 'A';

    const { avgPlace: _legacyAvg, winRate: _legacyWin, ...restComp } = comp;
    void _legacyAvg;
    void _legacyWin;

    comps.push({
      ...restComp,
      tier,
      playstyle,
      augmentTags: inferAugmentTags({ ...comp, playstyle }),
      coreTraits: cleanTraits,
      units: cleanUnits,
      avgPlacement,
      pickRate,
      top1Rate,
      top4Rate,
    });
  }

  return {
    purgedOldSet: isNewSet,
    metaVersion: nextMeta,
    champions,
    traits,
    items: { components, completed, emblems },
    comps,
    report,
  };
}
