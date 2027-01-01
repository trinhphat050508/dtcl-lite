import type { AugmentCategory, Comp } from './types';

const STALE_THRESHOLD_MS = 48 * 60 * 60 * 1000;

export interface MetaFreshness {
  label: string;
  isStale: boolean;
  ageHours: number;
}

/**
 * Formats an ISO updatedAt timestamp into a concise Vietnamese relative string.
 * Computed once on initial render (no background timers or setInterval).
 */
export function getMetaFreshness(updatedAtIso: string, nowMs: number = Date.now()): MetaFreshness {
  const parsed = Date.parse(updatedAtIso);
  if (Number.isNaN(parsed)) {
    return { label: 'Chưa rõ thời điểm cập nhật', isStale: true, ageHours: Infinity };
  }

  const diffMs = Math.max(0, nowMs - parsed);
  const ageMinutes = Math.floor(diffMs / 60000);
  const ageHours = diffMs / 3600000;
  const isStale = diffMs > STALE_THRESHOLD_MS;

  if (ageMinutes < 2) {
    return { label: 'Cập nhật vừa xong', isStale: false, ageHours };
  }
  if (ageMinutes < 60) {
    return { label: `Cập nhật ${ageMinutes} phút trước`, isStale: false, ageHours };
  }
  const wholeHours = Math.floor(ageHours);
  if (wholeHours < 24) {
    return { label: `Cập nhật ${wholeHours} giờ trước`, isStale, ageHours };
  }
  const wholeDays = Math.floor(wholeHours / 24);
  return {
    label: `Cập nhật ${wholeDays} ngày trước`,
    isStale,
    ageHours,
  };
}

/**
 * Backward-compatible static Augment category recommendation when a comp
 * does not explicitly carry `augmentTags` in comps.json.
 */
export function getCompAugmentTags(comp: Pick<Comp, 'augmentTags' | 'playstyle' | 'difficulty'>): AugmentCategory[] {
  if (Array.isArray(comp.augmentTags) && comp.augmentTags.length > 0) {
    return comp.augmentTags;
  }
  if (comp.playstyle === 'Fast 8' || comp.playstyle === 'Fast 9') {
    return comp.difficulty === 'Khó' ? ['Kinh tế', 'Trang bị', 'Giao tranh'] : ['Kinh tế', 'Giao tranh'];
  }
  if (comp.playstyle === 'Reroll') {
    return ['Kinh tế', 'Trang bị'];
  }
  return ['Giao tranh', 'Trang bị'];
}
