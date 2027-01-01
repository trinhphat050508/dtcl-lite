const VALID_TIERS = new Set(['S+', 'S', 'A', 'B']);
const VALID_DIFFICULTIES = new Set(['Dễ', 'Trung bình', 'Khó']);
const VALID_PLAYSTYLES = new Set(['Reroll', 'Cấp 7', 'Fast 8', 'Fast 9']);
const VALID_ROLES = new Set(['carry', 'tank', 'support']);
const VALID_AUGMENT_CATEGORIES = new Set(['Kinh tế', 'Trang bị', 'Giao tranh']);
const VALID_EMBLEM_BASES = new Set(['Spatula', 'FryingPan']);

function isNonEmptyString(val) {
  return typeof val === 'string' && val.trim().length > 0;
}

function isFiniteNumber(val) {
  return typeof val === 'number' && Number.isFinite(val);
}

export function validateMetaVersion(data) {
  const errors = [];
  if (!data || typeof data !== 'object') {
    return { valid: false, errors: ['meta_version must be an object'] };
  }
  if (!Number.isInteger(data.setNumber) || data.setNumber < 1) {
    errors.push('meta_version.setNumber must be a positive integer');
  }
  if (!isNonEmptyString(data.setName)) {
    errors.push('meta_version.setName must be a non-empty string');
  }
  if (!isNonEmptyString(data.patchVersion)) {
    errors.push('meta_version.patchVersion must be a non-empty string');
  }
  if (!isNonEmptyString(data.updatedAt) || Number.isNaN(Date.parse(data.updatedAt))) {
    errors.push('meta_version.updatedAt must be a valid ISO timestamp');
  }
  return { valid: errors.length === 0, errors };
}

export function validateChampions(list) {
  const errors = [];
  if (!Array.isArray(list)) {
    return { valid: false, errors: ['champions must be an array'] };
  }
  const seen = new Set();
  for (let i = 0; i < list.length; i += 1) {
    const c = list[i];
    if (!c || typeof c !== 'object') {
      errors.push(`champions[${i}] must be an object`);
      continue;
    }
    if (!isNonEmptyString(c.id)) errors.push(`champions[${i}].id invalid`);
    else if (seen.has(c.id)) errors.push(`duplicate champion id: ${c.id}`);
    else seen.add(c.id);

    if (!isNonEmptyString(c.name)) errors.push(`champions[${i}].name invalid`);
    if (!Number.isInteger(c.cost) || c.cost < 1 || c.cost > 7 || c.cost === 6) {
      errors.push(`champions[${i}].cost must be integer 1..5 or 7`);
    }
    if (!Array.isArray(c.traits) || !c.traits.every(isNonEmptyString)) {
      errors.push(`champions[${i}].traits must be a string array`);
    }
    if (c.isUnlockable !== undefined && typeof c.isUnlockable !== 'boolean') {
      errors.push(`champions[${i}].isUnlockable must be a boolean`);
    }
  }
  return { valid: errors.length === 0, errors };
}

export function validateTraits(list) {
  const errors = [];
  if (!Array.isArray(list)) {
    return { valid: false, errors: ['traits must be an array'] };
  }
  const seen = new Set();
  for (let i = 0; i < list.length; i += 1) {
    const t = list[i];
    if (!t || typeof t !== 'object') {
      errors.push(`traits[${i}] must be an object`);
      continue;
    }
    if (!isNonEmptyString(t.id)) errors.push(`traits[${i}].id invalid`);
    else if (seen.has(t.id)) errors.push(`duplicate trait id: ${t.id}`);
    else seen.add(t.id);

    if (!isNonEmptyString(t.name)) errors.push(`traits[${i}].name invalid`);
    if (
      !Array.isArray(t.breakpoints) ||
      t.breakpoints.length === 0 ||
      !t.breakpoints.every((n) => Number.isInteger(n) && n > 0)
    ) {
      errors.push(`traits[${i}].breakpoints must be positive integers`);
    }
  }
  return { valid: errors.length === 0, errors };
}

export function validateItems(dataset, { traitIds } = {}) {
  const errors = [];
  if (!dataset || typeof dataset !== 'object') {
    return { valid: false, errors: ['items must be an object'] };
  }
  if (!Array.isArray(dataset.components)) errors.push('items.components must be an array');
  if (!Array.isArray(dataset.completed)) errors.push('items.completed must be an array');
  if (dataset.emblems !== undefined && !Array.isArray(dataset.emblems)) {
    errors.push('items.emblems must be an array');
  }
  if (errors.length > 0) return { valid: false, errors };

  const compIds = new Set();
  for (let i = 0; i < dataset.components.length; i += 1) {
    const c = dataset.components[i];
    if (!isNonEmptyString(c?.id)) errors.push(`items.components[${i}].id invalid`);
    else if (compIds.has(c.id)) errors.push(`duplicate component id: ${c.id}`);
    else compIds.add(c.id);

    if (!isNonEmptyString(c?.name)) errors.push(`items.components[${i}].name invalid`);
    if (!isNonEmptyString(c?.shortName)) errors.push(`items.components[${i}].shortName invalid`);
    if (!isNonEmptyString(c?.stat)) errors.push(`items.components[${i}].stat invalid`);
  }

  const completedIds = new Set();
  for (let i = 0; i < dataset.completed.length; i += 1) {
    const item = dataset.completed[i];
    if (!isNonEmptyString(item?.id)) errors.push(`items.completed[${i}].id invalid`);
    else if (completedIds.has(item.id)) errors.push(`duplicate completed item id: ${item.id}`);
    else completedIds.add(item.id);

    if (!isNonEmptyString(item?.name)) errors.push(`items.completed[${i}].name invalid`);
    if (
      !Array.isArray(item?.recipe) ||
      item.recipe.length !== 2 ||
      !item.recipe.every((id) => compIds.has(id))
    ) {
      errors.push(`items.completed[${i}].recipe must contain 2 valid component IDs`);
    }
    if (!isNonEmptyString(item?.summary)) errors.push(`items.completed[${i}].summary invalid`);
    if (!Array.isArray(item?.tags)) errors.push(`items.completed[${i}].tags must be an array`);
  }

  const emblemIds = new Set();
  for (let i = 0; i < (dataset.emblems ?? []).length; i += 1) {
    const em = dataset.emblems[i];
    if (!isNonEmptyString(em?.id)) errors.push(`items.emblems[${i}].id invalid`);
    else if (emblemIds.has(em.id)) errors.push(`duplicate emblem id: ${em.id}`);
    else emblemIds.add(em.id);

    if (!isNonEmptyString(em?.name)) errors.push(`items.emblems[${i}].name invalid`);
    if (!isNonEmptyString(em?.traitId)) errors.push(`items.emblems[${i}].traitId invalid`);
    else if (traitIds && !traitIds.has(em.traitId)) {
      errors.push(`items.emblems[${i}] references unknown traitId: ${em.traitId}`);
    }
    if (typeof em?.craftable !== 'boolean') {
      errors.push(`items.emblems[${i}].craftable must be a boolean`);
    } else if (em.craftable) {
      if (!VALID_EMBLEM_BASES.has(em.baseItem)) {
        errors.push(`items.emblems[${i}].baseItem must be Spatula or FryingPan`);
      }
      if (!compIds.has(em.componentId)) {
        errors.push(`items.emblems[${i}].componentId must be a valid base component ID`);
      }
    }
    if (!isNonEmptyString(em?.summary)) errors.push(`items.emblems[${i}].summary invalid`);
  }

  return { valid: errors.length === 0, errors };
}

export function validateComps(list, { championIds, traitIds, completedItemIds }) {
  const errors = [];
  if (!Array.isArray(list)) {
    return { valid: false, errors: ['comps must be an array'] };
  }
  const seen = new Set();
  for (let i = 0; i < list.length; i += 1) {
    const comp = list[i];
    if (!isNonEmptyString(comp?.id)) errors.push(`comps[${i}].id invalid`);
    else if (seen.has(comp.id)) errors.push(`duplicate comp id: ${comp.id}`);
    else seen.add(comp.id);

    if (!isNonEmptyString(comp?.name)) errors.push(`comps[${i}].name invalid`);
    if (!VALID_TIERS.has(comp?.tier)) errors.push(`comps[${i}].tier invalid`);
    if (!VALID_DIFFICULTIES.has(comp?.difficulty)) errors.push(`comps[${i}].difficulty invalid`);
    if (!VALID_PLAYSTYLES.has(comp?.playstyle)) errors.push(`comps[${i}].playstyle invalid`);
    if (
      comp?.augmentTags !== undefined &&
      (!Array.isArray(comp.augmentTags) ||
        !comp.augmentTags.every((tag) => VALID_AUGMENT_CATEGORIES.has(tag)))
    ) {
      errors.push(`comps[${i}].augmentTags must contain only Kinh tế, Trang bị, Giao tranh`);
    }

    if (!isFiniteNumber(comp?.avgPlacement) || comp.avgPlacement < 1 || comp.avgPlacement > 8) {
      errors.push(`comps[${i}].avgPlacement must be between 1 and 8`);
    }
    if (!isFiniteNumber(comp?.pickRate) || comp.pickRate < 0 || comp.pickRate > 100) {
      errors.push(`comps[${i}].pickRate must be between 0 and 100`);
    }
    if (!isFiniteNumber(comp?.top1Rate) || comp.top1Rate < 0 || comp.top1Rate > 100) {
      errors.push(`comps[${i}].top1Rate must be between 0 and 100`);
    }
    if (!isFiniteNumber(comp?.top4Rate) || comp.top4Rate < 0 || comp.top4Rate > 100) {
      errors.push(`comps[${i}].top4Rate must be between 0 and 100`);
    }

    if (!Array.isArray(comp?.coreTraits) || comp.coreTraits.length === 0) {
      errors.push(`comps[${i}].coreTraits must be non-empty`);
    } else {
      for (const ct of comp.coreTraits) {
        if (!traitIds.has(ct.traitId)) {
          errors.push(`comps[${i}] references unknown traitId: ${ct.traitId}`);
        }
      }
    }

    if (!Array.isArray(comp?.units) || comp.units.length < 4) {
      errors.push(`comps[${i}].units must contain at least 4 units`);
    } else {
      for (const u of comp.units) {
        if (!championIds.has(u.championId)) {
          errors.push(`comps[${i}] references unknown championId: ${u.championId}`);
        }
        if (!VALID_ROLES.has(u.role)) {
          errors.push(`comps[${i}] unit ${u.championId} has invalid role: ${u.role}`);
        }
        if (!Array.isArray(u.pos) || u.pos.length !== 2) {
          errors.push(`comps[${i}] unit ${u.championId} has invalid pos`);
        } else {
          const [r, c] = u.pos;
          if (!Number.isInteger(r) || r < 0 || r > 3 || !Number.isInteger(c) || c < 0 || c > 6) {
            errors.push(`comps[${i}] unit ${u.championId} pos out of 4x7 bounds: [${r},${c}]`);
          }
        }
        if (!Array.isArray(u.items)) {
          errors.push(`comps[${i}] unit ${u.championId} items must be an array`);
        } else {
          for (const itemId of u.items) {
            if (!completedItemIds.has(itemId)) {
              errors.push(`comps[${i}] unit ${u.championId} references unknown itemId: ${itemId}`);
            }
          }
        }
      }
    }

    if (
      !comp?.notes ||
      !isNonEmptyString(comp.notes.early) ||
      !isNonEmptyString(comp.notes.mid) ||
      !isNonEmptyString(comp.notes.late)
    ) {
      errors.push(`comps[${i}].notes must contain early, mid, and late strings`);
    }
  }
  return { valid: errors.length === 0, errors };
}

export function validateFullDataset({ metaVersion, champions, traits, items, comps }) {
  const traitIds = new Set((traits ?? []).map((t) => t.id));
  const championIds = new Set((champions ?? []).map((c) => c.id));
  const completedItemIds = new Set((items?.completed ?? []).map((i) => i.id));

  const results = [
    validateMetaVersion(metaVersion),
    validateTraits(traits),
    validateChampions(champions),
    validateItems(items, { traitIds }),
  ];

  // Verify champion trait references too
  const champTraitErrors = [];
  for (const ch of champions ?? []) {
    for (const tid of ch.traits ?? []) {
      if (!traitIds.has(tid)) {
        champTraitErrors.push(`champion ${ch.id} references unknown traitId: ${tid}`);
      }
    }
  }
  if (champTraitErrors.length > 0) {
    results.push({ valid: false, errors: champTraitErrors });
  }

  results.push(validateComps(comps, { championIds, traitIds, completedItemIds }));

  const errors = results.flatMap((r) => r.errors);
  return { valid: errors.length === 0, errors };
}
