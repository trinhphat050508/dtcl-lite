const VALID_AUGMENT_CATEGORIES = new Set(['Kinh tế', 'Trang bị', 'Giao tranh']);

function inferAugmentTags(comp) {
  const existing = Array.isArray(comp?.augmentTags)
    ? [...new Set(comp.augmentTags.filter((tag) => VALID_AUGMENT_CATEGORIES.has(tag)))]
    : [];
  if (existing.length > 0) return existing;
  if (comp?.playstyle === 'Fast 8') {
    return comp?.difficulty === 'Khó'
      ? ['Kinh tế', 'Trang bị', 'Giao tranh']
      : ['Kinh tế', 'Giao tranh'];
  }
  if (comp?.playstyle === 'Reroll') {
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

/**
 * Runs a strict Set-Change Purge + Cross-Reference Integrity Check.
 *
 * Rules:
 * 1. If prevMeta.setNumber !== nextMeta.setNumber (new Set):
 *    - Completely discards ALL old champions, traits, items, and comps (zero merging).
 *    - Uses only fresh Riot API comps for the new set if provided; otherwise starts clean with [].
 * 2. If same Set (patch update):
 *    - Overwrites champions/traits/items with latest patch definitions.
 *    - Uses fresh riotComps if non-empty; otherwise keeps existingComps (safe when API key is missing/expired).
 * 3. Always runs Cross-Reference Integrity Check:
 *    - Drops invalid/removed traits, champions, items, and ghost references inside comps.
 *    - Drops any comp with < 4 remaining valid units or without a Carry unit.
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

    comps.push({
      ...comp,
      augmentTags: inferAugmentTags(comp),
      coreTraits: cleanTraits,
      units: cleanUnits,
    });
  }

  return {
    purgedOldSet: isNewSet,
    metaVersion: nextMeta,
    champions,
    traits,
    items: { components, completed },
    comps,
    report,
  };
}
