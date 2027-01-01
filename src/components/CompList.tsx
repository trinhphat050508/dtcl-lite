import { useMemo } from 'react';
import { useVersionedStorage } from '../hooks/useVersionedStorage';
import { normalizeText } from '../lib/itemMatcher';
import { compMatchesQuery, sortComps } from '../lib/metaAnalytics';
import type {
  Champion,
  Comp,
  CompletedItem,
  CompSortKey,
  Difficulty,
  Playstyle,
  Tier,
  Trait,
} from '../lib/types';
import { CompCard } from './CompCard';
import { SpotlightStrip } from './SpotlightStrip';

interface CompFilters {
  tier: Tier | 'ALL';
  playstyle: Playstyle | 'ALL';
  difficulty: Difficulty | 'ALL';
  traitId: string;
  itemId: string;
  onlyCraftable: boolean;
  sortBy: CompSortKey;
}

const DEFAULT_FILTERS: CompFilters = {
  tier: 'ALL',
  playstyle: 'ALL',
  difficulty: 'ALL',
  traitId: 'ALL',
  itemId: 'ALL',
  onlyCraftable: false,
  sortBy: 'avgPlacement',
};

const SORT_OPTIONS: { key: CompSortKey; label: string }[] = [
  { key: 'avgPlacement', label: 'Hạng TB' },
  { key: 'top4Rate', label: 'Top 4' },
  { key: 'top1Rate', label: 'Top 1' },
  { key: 'pickRate', label: 'TL chọn' },
];

interface CompListProps {
  versionKey: string;
  searchQuery: string;
  comps: readonly Comp[];
  traits: readonly Trait[];
  completedItems: readonly CompletedItem[];
  craftableItemIds: ReadonlySet<string>;
  championById: ReadonlyMap<string, Champion>;
  traitById: ReadonlyMap<string, Trait>;
  completedById: ReadonlyMap<string, CompletedItem>;
  compactMode: boolean;
  compareIds: readonly string[];
  onToggleCompare: (compId: string) => void;
  onOpenCompare: () => void;
  onClearCompare: () => void;
  onSelectComp: (comp: Comp) => void;
  onSelectItem: (item: CompletedItem) => void;
}

export function CompList({
  versionKey,
  searchQuery,
  comps,
  traits,
  completedItems,
  craftableItemIds,
  championById,
  traitById,
  completedById,
  compactMode,
  compareIds,
  onToggleCompare,
  onOpenCompare,
  onClearCompare,
  onSelectComp,
  onSelectItem,
}: CompListProps) {
  const [filters, setFilters] = useVersionedStorage<CompFilters>(
    versionKey,
    'comp-filters-v2',
    DEFAULT_FILTERS,
  );

  const activeTraitOptions = useMemo(() => {
    const usedIds = new Set<string>();
    for (const comp of comps) {
      for (const ct of comp.coreTraits) usedIds.add(ct.traitId);
    }
    return traits
      .filter((t) => usedIds.has(t.id))
      .sort((a, b) => a.name.localeCompare(b.name, 'vi'));
  }, [comps, traits]);

  const activeItemOptions = useMemo(() => {
    const usedIds = new Set<string>();
    for (const comp of comps) {
      for (const u of comp.units) {
        for (const itemId of u.items) usedIds.add(itemId);
      }
    }
    return completedItems
      .filter((item) => usedIds.has(item.id))
      .sort((a, b) => a.name.localeCompare(b.name, 'vi'));
  }, [comps, completedItems]);

  const filteredComps = useMemo(() => {
    const q = normalizeText(searchQuery);

    const matched = comps.filter((comp) => {
      if (filters.tier !== 'ALL' && comp.tier !== filters.tier) return false;
      if (filters.playstyle !== 'ALL' && comp.playstyle !== filters.playstyle) return false;
      if (filters.difficulty !== 'ALL' && comp.difficulty !== filters.difficulty) return false;
      if (
        filters.traitId !== 'ALL' &&
        !comp.coreTraits.some((t) => t.traitId === filters.traitId)
      ) {
        return false;
      }
      if (
        filters.itemId !== 'ALL' &&
        !comp.units.some((u) => u.items.includes(filters.itemId))
      ) {
        return false;
      }
      if (
        filters.onlyCraftable &&
        craftableItemIds.size > 0 &&
        !comp.units.some((u) => u.items.some((id) => craftableItemIds.has(id)))
      ) {
        return false;
      }

      if (q.length > 0 && !compMatchesQuery(comp, q, { championById, traitById, completedById })) {
        return false;
      }
      return true;
    });

    return sortComps(matched, filters.sortBy);
  }, [
    comps,
    searchQuery,
    filters,
    craftableItemIds,
    championById,
    traitById,
    completedById,
  ]);

  const hasActiveFilters =
    filters.tier !== 'ALL' ||
    filters.playstyle !== 'ALL' ||
    filters.difficulty !== 'ALL' ||
    filters.traitId !== 'ALL' ||
    filters.itemId !== 'ALL' ||
    filters.onlyCraftable;

  const compareSet = useMemo(() => new Set(compareIds), [compareIds]);
  const comparedComps = useMemo(
    () =>
      compareIds
        .map((id) => comps.find((c) => c.id === id))
        .filter((c): c is Comp => Boolean(c)),
    [compareIds, comps],
  );

  return (
    <section className="space-y-3" aria-label="Danh sách đội hình Meta">
      {/* 3-card Spotlight Strip */}
      {!compactMode && comps.length > 0 && (
        <SpotlightStrip
          comps={comps}
          championById={championById}
          onSelectComp={onSelectComp}
        />
      )}

      {/* Multi-dimensional filter & sort bar */}
      <div className="rounded-xl border border-slate-800 bg-[#111827] p-3">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {/* Tier pills */}
          <div className="flex flex-wrap items-center gap-1">
            <span className="text-[11px] text-slate-500">Tier:</span>
            {(['ALL', 'S+', 'S', 'A', 'B'] as const).map((tier) => (
              <button
                key={tier}
                type="button"
                onClick={() => setFilters((prev) => ({ ...prev, tier }))}
                className={`rounded-md px-2 py-1 text-[11px] font-semibold transition-colors ${
                  filters.tier === tier
                    ? 'bg-amber-500 text-slate-950'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                {tier === 'ALL' ? 'Tất cả' : tier}
              </button>
            ))}
          </div>

          {/* Playstyle pills */}
          <div className="flex flex-wrap items-center gap-1">
            <span className="text-[11px] text-slate-500">Lối chơi:</span>
            {(['ALL', 'Reroll', 'Cấp 7', 'Fast 8', 'Fast 9'] as const).map((playstyle) => (
              <button
                key={playstyle}
                type="button"
                onClick={() => setFilters((prev) => ({ ...prev, playstyle }))}
                className={`rounded-md px-2 py-1 text-[11px] font-semibold transition-colors ${
                  filters.playstyle === playstyle
                    ? 'bg-sky-500 text-slate-950'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                {playstyle === 'ALL' ? 'Tất cả' : playstyle}
              </button>
            ))}
          </div>

          {/* Difficulty pills */}
          <div className="flex flex-wrap items-center gap-1">
            <span className="text-[11px] text-slate-500">Độ khó:</span>
            {(['ALL', 'Dễ', 'Trung bình', 'Khó'] as const).map((difficulty) => (
              <button
                key={difficulty}
                type="button"
                onClick={() => setFilters((prev) => ({ ...prev, difficulty }))}
                className={`rounded-md px-2 py-1 text-[11px] font-semibold transition-colors ${
                  filters.difficulty === difficulty
                    ? 'bg-emerald-500 text-slate-950'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                {difficulty === 'ALL' ? 'Tất cả' : difficulty}
              </button>
            ))}
          </div>
        </div>

        {/* Second filter row: Trait dropdown, Owned Item dropdown, Sort pills */}
        <div className="mt-2.5 flex flex-wrap items-center gap-2 border-t border-slate-800/80 pt-2.5">
          <select
            value={filters.traitId}
            onChange={(e) => setFilters((prev) => ({ ...prev, traitId: e.target.value }))}
            className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-200 focus:border-amber-400 focus:outline-none"
            aria-label="Lọc theo tộc hệ"
          >
            <option value="ALL">Tất cả Tộc / Hệ</option>
            {activeTraitOptions.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>

          <select
            value={filters.itemId}
            onChange={(e) => setFilters((prev) => ({ ...prev, itemId: e.target.value }))}
            className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-200 focus:border-amber-400 focus:outline-none"
            aria-label="Lọc theo đồ đang có"
          >
            <option value="ALL">Đồ đang có: Tất cả</option>
            {activeItemOptions.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>

          {craftableItemIds.size > 0 && (
            <button
              type="button"
              onClick={() =>
                setFilters((prev) => ({ ...prev, onlyCraftable: !prev.onlyCraftable }))
              }
              aria-pressed={filters.onlyCraftable}
              className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                filters.onlyCraftable
                  ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                  : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-amber-400/60'
              }`}
            >
              Khớp mảnh đang cầm ({craftableItemIds.size} đồ)
            </button>
          )}

          {/* Sort controls */}
          <div className="ml-auto flex flex-wrap items-center gap-1">
            <span className="text-[11px] text-slate-500">Sắp xếp:</span>
            {SORT_OPTIONS.map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => setFilters((prev) => ({ ...prev, sortBy: opt.key }))}
                className={`rounded-md px-2 py-1 text-[11px] font-semibold transition-colors ${
                  filters.sortBy === opt.key
                    ? 'bg-slate-100 text-slate-950'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => setFilters(DEFAULT_FILTERS)}
              className="text-[11px] font-semibold text-amber-300 hover:underline"
            >
              Đặt lại
            </button>
          )}
        </div>
      </div>

      {/* Results count */}
      {!compactMode && (
        <div className="flex items-center justify-between px-1 text-xs text-slate-400">
          <span>
            Hiển thị <strong className="text-slate-200">{filteredComps.length}</strong> /{' '}
            {comps.length} đội hình — Bấm card xem sơ đồ 4×7 hoặc chọn 2 bài bấm{' '}
            <strong className="text-emerald-300">So sánh</strong> để xoay bài
          </span>
        </div>
      )}

      {/* Cards list */}
      {comps.length === 0 ? (
        <div className="rounded-xl border border-slate-800 bg-[#111827] p-8 text-center text-sm text-slate-400">
          Mùa giải mới vừa được cập nhật và dữ liệu cũ đã được dọn sạch. Danh sách đội hình Meta sẽ
          xuất hiện ngay sau đợt tổng hợp trận đấu tiếp theo.
        </div>
      ) : filteredComps.length === 0 ? (
        <div className="rounded-xl border border-slate-800 bg-[#111827] p-8 text-center text-sm text-slate-400">
          Không tìm thấy đội hình phù hợp bộ lọc hoặc từ khóa hiện tại.
        </div>
      ) : (
        <div className={compactMode ? 'grid gap-2' : 'grid gap-2.5'}>
          {filteredComps.map((comp) => (
            <CompCard
              key={comp.id}
              comp={comp}
              championById={championById}
              traitById={traitById}
              completedById={completedById}
              compactMode={compactMode}
              isCompared={compareSet.has(comp.id)}
              compareDisabled={compareIds.length >= 2}
              onToggleCompare={onToggleCompare}
              onSelectComp={onSelectComp}
              onSelectItem={onSelectItem}
            />
          ))}
        </div>
      )}

      {/* Sticky Pivot Compare bar when 1-2 comps are selected */}
      {comparedComps.length > 0 && (
        <div className="sticky bottom-3 z-20 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-500/60 bg-[#0d1824] px-3 py-2.5">
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="font-bold text-emerald-300">
              Xoay bài ({comparedComps.length}/2):
            </span>
            {comparedComps.map((c) => (
              <span
                key={c.id}
                className="rounded-md border border-slate-700 bg-slate-900 px-2 py-0.5 text-slate-200"
              >
                {c.name}
              </span>
            ))}
            {comparedComps.length === 1 && (
              <span className="text-[11px] text-slate-400">— chọn thêm 1 đội hình nữa</span>
            )}
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onClearCompare}
              className="rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1 text-xs font-medium text-slate-300 hover:bg-slate-700"
            >
              Xóa
            </button>
            <button
              type="button"
              disabled={comparedComps.length < 2}
              onClick={onOpenCompare}
              className={`rounded-lg px-3 py-1 text-xs font-bold transition-colors ${
                comparedComps.length === 2
                  ? 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                  : 'cursor-not-allowed bg-slate-800 text-slate-500'
              }`}
            >
              So sánh ngay
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
