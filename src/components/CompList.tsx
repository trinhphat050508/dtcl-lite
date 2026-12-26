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
      <div className="flex items-center justify-between px-1 text-xs text-slate-400">
        <span>
          Hiển thị <strong className="text-slate-200">{filteredComps.length}</strong> / {comps.length}{' '}
          đội hình — Bấm vào card để xem sơ đồ 4×7 &amp; đồ chuẩn
        </span>
      </div>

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
        <div className="grid gap-3">
          {filteredComps.map((comp) => (
            <CompCard
              key={comp.id}
              comp={comp}
              championById={championById}
              traitById={traitById}
              completedById={completedById}
              onSelectComp={onSelectComp}
              onSelectItem={onSelectItem}
            />
          ))}
        </div>
      )}
    </section>
  );
}
