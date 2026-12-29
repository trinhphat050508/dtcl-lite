import { useMemo } from 'react';
import { useVersionedStorage } from '../hooks/useVersionedStorage';
import { normalizeText } from '../lib/itemMatcher';
import type {
  Champion,
  Comp,
  CompletedItem,
  Difficulty,
  Playstyle,
  Tier,
  Trait,
} from '../lib/types';
import { CompCard } from './CompCard';

interface CompFilters {
  query: string;
  tier: Tier | 'ALL';
  playstyle: Playstyle | 'ALL';
  difficulty: Difficulty | 'ALL';
  traitId: string;
}

const DEFAULT_FILTERS: CompFilters = {
  query: '',
  tier: 'ALL',
  playstyle: 'ALL',
  difficulty: 'ALL',
  traitId: 'ALL',
};

const TIER_ORDER: Record<Tier, number> = { S: 0, A: 1, B: 2 };

interface CompListProps {
  versionKey: string;
  comps: readonly Comp[];
  traits: readonly Trait[];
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
  comps,
  traits,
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
    'comp-filters',
    DEFAULT_FILTERS,
  );

  const activeTraitOptions = useMemo(() => {
    const usedIds = new Set<string>();
    for (const comp of comps) {
      for (const ct of comp.coreTraits) usedIds.add(ct.traitId);
    }
    return traits.filter((t) => usedIds.has(t.id));
  }, [comps, traits]);

  const filteredComps = useMemo(() => {
    const q = normalizeText(filters.query);

    return [...comps]
      .filter((comp) => {
        if (filters.tier !== 'ALL' && comp.tier !== filters.tier) return false;
        if (filters.playstyle !== 'ALL' && comp.playstyle !== filters.playstyle) return false;
        if (filters.difficulty !== 'ALL' && comp.difficulty !== filters.difficulty) return false;
        if (
          filters.traitId !== 'ALL' &&
          !comp.coreTraits.some((t) => t.traitId === filters.traitId)
        ) {
          return false;
        }

        if (q.length > 0) {
          const nameMatch = normalizeText(comp.name).includes(q);
          const traitMatch = comp.coreTraits.some((ct) => {
            const tr = traitById.get(ct.traitId);
            return tr ? normalizeText(tr.name).includes(q) : false;
          });
          const unitMatch = comp.units.some((u) => {
            const ch = championById.get(u.championId);
            return ch ? normalizeText(ch.name).includes(q) : false;
          });
          if (!nameMatch && !traitMatch && !unitMatch) return false;
        }
        return true;
      })
      .sort((a, b) => TIER_ORDER[a.tier] - TIER_ORDER[b.tier] || (a.avgPlace ?? 5) - (b.avgPlace ?? 5));
  }, [comps, filters, championById, traitById]);

  const hasActiveFilters =
    filters.query !== '' ||
    filters.tier !== 'ALL' ||
    filters.playstyle !== 'ALL' ||
    filters.difficulty !== 'ALL' ||
    filters.traitId !== 'ALL';

  const compareSet = useMemo(() => new Set(compareIds), [compareIds]);
  const comparedComps = useMemo(
    () => compareIds.map((id) => comps.find((c) => c.id === id)).filter((c): c is Comp => Boolean(c)),
    [compareIds, comps],
  );

  return (
    <section className="space-y-3" aria-label="Danh sách đội hình Meta">
      {/* Compact filter bar */}
      <div className="rounded-xl border border-slate-800 bg-[#111827] p-3">
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            type="search"
            value={filters.query}
            onChange={(e) => setFilters((prev) => ({ ...prev, query: e.target.value }))}
            placeholder="Tìm đội hình, tướng (Mordekaiser, Ahri, Jinx...) hoặc tộc/hệ (K/DA, Pentakill)..."
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-100 placeholder-slate-500 focus:border-amber-400 focus:outline-none sm:text-sm"
            aria-label="Tìm kiếm đội hình"
          />
          <select
            value={filters.traitId}
            onChange={(e) => setFilters((prev) => ({ ...prev, traitId: e.target.value }))}
            className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-2 text-xs text-slate-200 focus:border-amber-400 focus:outline-none sm:w-48"
            aria-label="Lọc theo tộc hệ"
          >
            <option value="ALL">Tất cả Tộc / Hệ</option>
            {activeTraitOptions.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </div>

        <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs">
          {/* Tier pills */}
          <div className="flex items-center gap-1">
            <span className="text-[11px] text-slate-500">Tier:</span>
            {(['ALL', 'S', 'A', 'B'] as const).map((tier) => (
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
          <div className="flex items-center gap-1">
            <span className="text-[11px] text-slate-500">Lối chơi:</span>
            {(['ALL', 'Fast 8', 'Reroll', 'Tempo'] as const).map((playstyle) => (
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
          <div className="flex items-center gap-1">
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

          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => setFilters(DEFAULT_FILTERS)}
              className="ml-auto text-[11px] font-medium text-amber-300 hover:underline"
            >
              Đặt lại bộ lọc
            </button>
          )}
        </div>
      </div>

      {/* Results count */}
      {!compactMode && (
        <div className="flex items-center justify-between px-1 text-xs text-slate-400">
          <span>
            Hiển thị <strong className="text-slate-200">{filteredComps.length}</strong> /{' '}
            {comps.length} đội hình — Bấm card xem 4×7 hoặc chọn 2 bài bấm{' '}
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
          Không tìm thấy đội hình phù hợp bộ lọc hiện tại.
        </div>
      ) : (
        <div className={compactMode ? 'grid gap-2' : 'grid gap-3'}>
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
