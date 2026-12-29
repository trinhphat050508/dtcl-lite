import { useMemo, useState } from 'react';
import {
  getCraftableItems,
  normalizeText,
  recommendCompsCombined,
  type ComponentCounts,
} from '../lib/itemMatcher';
import type { BaseComponent, Champion, Comp, CompletedItem } from '../lib/types';
import { ComponentIcon } from './ItemBadge';

const MAX_SELECTED_CHAMPIONS = 3;

interface ItemBuilderProps {
  components: readonly BaseComponent[];
  completedItems: readonly CompletedItem[];
  champions: readonly Champion[];
  comps: readonly Comp[];
  componentById: ReadonlyMap<string, BaseComponent>;
  championById: ReadonlyMap<string, Champion>;
  completedById: ReadonlyMap<string, CompletedItem>;
  ownedComponents: ComponentCounts;
  onOwnedChange: (next: ComponentCounts | ((prev: ComponentCounts) => ComponentCounts)) => void;
  ownedChampions: readonly string[];
  onOwnedChampionsChange: (next: string[] | ((prev: string[]) => string[])) => void;
  compactMode: boolean;
  onSelectItem: (item: CompletedItem) => void;
  onSelectComp: (comp: Comp) => void;
}

export function ItemBuilder({
  components,
  completedItems,
  champions,
  comps,
  componentById,
  championById,
  completedById,
  ownedComponents,
  onOwnedChange,
  ownedChampions,
  onOwnedChampionsChange,
  compactMode,
  onSelectItem,
  onSelectComp,
}: ItemBuilderProps) {
  const [itemSearch, setItemSearch] = useState('');
  const [champSearch, setChampSearch] = useState('');

  const totalSelectedComponents = useMemo(
    () => Object.values(ownedComponents).reduce((sum, n) => sum + n, 0),
    [ownedComponents],
  );

  // Prioritize champions appearing in current Meta Comps (carries/tanks first) for fast 1-click picking
  const rankedChampions = useMemo(() => {
    const scoreById = new Map<string, number>();
    for (const comp of comps) {
      for (const u of comp.units) {
        const w = u.role === 'carry' ? 4 : u.role === 'tank' ? 2 : 1;
        scoreById.set(u.championId, (scoreById.get(u.championId) ?? 0) + w);
      }
    }
    return [...champions].sort(
      (a, b) =>
        (scoreById.get(b.id) ?? 0) - (scoreById.get(a.id) ?? 0) ||
        a.cost - b.cost ||
        a.name.localeCompare(b.name, 'vi'),
    );
  }, [champions, comps]);

  const displayedChampions = useMemo(() => {
    const q = normalizeText(champSearch);
    if (!q) return rankedChampions.slice(0, 18);
    return rankedChampions.filter((c) => normalizeText(c.name).includes(q)).slice(0, 18);
  }, [rankedChampions, champSearch]);

  const ownedChampSet = useMemo(() => new Set(ownedChampions), [ownedChampions]);

  const craftableItems = useMemo(
    () => getCraftableItems(completedItems, ownedComponents),
    [completedItems, ownedComponents],
  );

  const craftableSet = useMemo(
    () => new Set(craftableItems.map((item) => item.id)),
    [craftableItems],
  );

  const recommendedComps = useMemo(
    () => recommendCompsCombined(comps, craftableSet, ownedChampions).slice(0, 6),
    [comps, craftableSet, ownedChampions],
  );

  const showRecommendations = totalSelectedComponents >= 2 || ownedChampions.length > 0;

  const displayedItems = useMemo(() => {
    const baseList = totalSelectedComponents >= 2 ? craftableItems : completedItems;
    const q = normalizeText(itemSearch);
    if (!q) return baseList;
    return baseList.filter((item) => {
      if (normalizeText(item.name).includes(q)) return true;
      if (normalizeText(item.summary).includes(q)) return true;
      if (item.tags.some((t) => normalizeText(t).includes(q))) return true;
      return item.recipe.some((compId) => {
        const c = componentById.get(compId);
        return c ? normalizeText(c.name).includes(q) || normalizeText(c.shortName).includes(q) : false;
      });
    });
  }, [totalSelectedComponents, craftableItems, completedItems, itemSearch, componentById]);

  const toggleComponent = (id: string) => {
    onOwnedChange((prev) => {
      const current = prev[id] ?? 0;
      const next = { ...prev };
      if (current === 0) {
        next[id] = 1;
      } else {
        delete next[id];
      }
      return next;
    });
  };

  const adjustComponent = (id: string, delta: number) => {
    onOwnedChange((prev) => {
      const current = prev[id] ?? 0;
      const updated = Math.max(0, Math.min(4, current + delta));
      const next = { ...prev };
      if (updated === 0) {
        delete next[id];
      } else {
        next[id] = updated;
      }
      return next;
    });
  };

  const toggleChampion = (id: string) => {
    onOwnedChampionsChange((prev) => {
      if (prev.includes(id)) {
        return prev.filter((c) => c !== id);
      }
      if (prev.length >= MAX_SELECTED_CHAMPIONS) {
        return prev;
      }
      return [...prev, id];
    });
  };

  const clearAll = () => {
    onOwnedChange({});
    onOwnedChampionsChange([]);
  };

  return (
    <section className="space-y-4" aria-label="Công cụ ghép đồ và gợi ý chốt bài">
      {/* Component picker */}
      <div className="rounded-xl border border-slate-800 bg-[#111827] p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-slate-100">
              Chọn mảnh trang bị đang có
            </h2>
            {!compactMode && (
              <p className="text-[11px] text-slate-400">
                Tick từ 2 mảnh để lọc đồ ghép được &amp; kết hợp chọn tướng bên dưới để chốt bài nhanh.
              </p>
            )}
          </div>
          {(totalSelectedComponents > 0 || ownedChampions.length > 0) && (
            <button
              type="button"
              onClick={clearAll}
              className="rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1 text-xs font-semibold text-amber-300 hover:bg-slate-700"
            >
              Xóa hết ({totalSelectedComponents + ownedChampions.length})
            </button>
          )}
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2 md:grid-cols-4">
          {components.map((comp) => {
            const count = ownedComponents[comp.id] ?? 0;
            const selected = count > 0;
            return (
              <div
                key={comp.id}
                className={`flex flex-col gap-2 rounded-lg border p-2 transition-colors sm:flex-row sm:items-center sm:justify-between ${
                  selected
                    ? 'border-amber-400/80 bg-amber-500/15'
                    : 'border-slate-800 bg-slate-900/80 hover:border-slate-700'
                }`}
              >
                <button
                  type="button"
                  onClick={() => toggleComponent(comp.id)}
                  className="flex min-w-0 flex-1 items-center gap-2 text-left"
                >
                  <ComponentIcon component={comp} size="md" />
                  <div className="min-w-0">
                    <div className="truncate text-xs font-semibold text-slate-100">
                      {comp.shortName}
                    </div>
                    <div className="truncate text-[10px] text-slate-400">{comp.stat}</div>
                  </div>
                </button>

                {selected ? (
                  <div className="flex shrink-0 items-center justify-end gap-1">
                    <button
                      type="button"
                      onClick={() => adjustComponent(comp.id, -1)}
                      className="flex h-6 w-6 items-center justify-center rounded bg-slate-900 text-xs font-bold text-slate-200 hover:bg-slate-800"
                      aria-label={`Giảm ${comp.name}`}
                    >
                      −
                    </button>
                    <span className="min-w-[14px] text-center text-xs font-black text-amber-300">
                      {count}
                    </span>
                    <button
                      type="button"
                      onClick={() => adjustComponent(comp.id, 1)}
                      className="flex h-6 w-6 items-center justify-center rounded bg-amber-500 text-xs font-bold text-slate-950 hover:bg-amber-400"
                      aria-label={`Thêm ${comp.name}`}
                    >
                      +
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => adjustComponent(comp.id, 1)}
                    className="hidden h-6 w-6 shrink-0 items-center justify-center rounded border border-slate-700 bg-slate-800 text-xs font-bold text-slate-300 hover:border-amber-400 hover:text-amber-300 sm:flex"
                    aria-label={`Chọn ${comp.name}`}
                  >
                    +
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Champion picker (1-3 units on board/bench) */}
      <div className="rounded-xl border border-slate-800 bg-[#111827] p-3.5">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-sm font-bold text-slate-100">
              Chọn tướng đang có ({ownedChampions.length}/{MAX_SELECTED_CHAMPIONS})
            </h2>
            {!compactMode && (
              <p className="text-[11px] text-slate-400">
                Tick thêm 1–3 tướng trên sân hoặc hàng chờ để gợi ý chốt bài kết hợp cả tướng lẫn mảnh đồ.
              </p>
            )}
          </div>
          <input
            type="search"
            value={champSearch}
            onChange={(e) => setChampSearch(e.target.value)}
            placeholder="Tìm tướng (Ahri, Mordekaiser, Jinx...)"
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-slate-100 placeholder-slate-500 focus:border-emerald-400 focus:outline-none sm:w-64"
            aria-label="Tìm tướng đang có"
          />
        </div>

        {/* Selected champion chips */}
        {ownedChampions.length > 0 && (
          <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
            {ownedChampions.map((id) => {
              const ch = championById.get(id);
              if (!ch) return null;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => toggleChampion(id)}
                  className="inline-flex items-center gap-1.5 rounded-md border border-emerald-400/80 bg-emerald-500/20 px-2 py-1 text-xs font-semibold text-emerald-100 hover:bg-emerald-500/30"
                >
                  <span>{ch.name}</span>
                  <span className="text-[10px] text-emerald-300">✕</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Quick-pick champion pills */}
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {displayedChampions.map((ch) => {
            const selected = ownedChampSet.has(ch.id);
            const atLimit = !selected && ownedChampions.length >= MAX_SELECTED_CHAMPIONS;
            return (
              <button
                key={ch.id}
                type="button"
                disabled={atLimit}
                onClick={() => toggleChampion(ch.id)}
                className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-xs font-medium transition-colors ${
                  selected
                    ? 'border-emerald-400 bg-emerald-500/20 text-emerald-100'
                    : atLimit
                      ? 'cursor-not-allowed border-slate-800 bg-slate-900/40 text-slate-600'
                      : 'border-slate-700 bg-slate-900 text-slate-200 hover:border-emerald-400/60 hover:bg-slate-800'
                }`}
              >
                <span>{ch.name}</span>
                <span className="text-[10px] text-slate-400">{ch.cost}v</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Combined Comp Recommendations (Champions + Craftable Items) */}
      {showRecommendations && (
        <div className="rounded-xl border border-amber-500/35 bg-[#111827] p-3.5">
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-1">
            <h3 className="text-xs font-bold uppercase tracking-wider text-amber-300">
              Gợi ý chốt bài phù hợp nhất ({recommendedComps.length})
            </h3>
            <span className="text-[11px] text-slate-400">Chấm điểm kết hợp Tướng + Đồ chuẩn</span>
          </div>

          {recommendedComps.length === 0 ? (
            <p className="text-xs text-slate-400">
              Chưa có đội hình nào trùng khớp với tướng và mảnh đồ hiện tại.
            </p>
          ) : (
            <div className="grid gap-2 sm:grid-cols-2">
              {recommendedComps.map(({ comp, matchedChampions, matchedItems, reasonLabel }) => (
                <button
                  key={comp.id}
                  type="button"
                  onClick={() => onSelectComp(comp)}
                  className="flex flex-col gap-1.5 rounded-lg border border-slate-800 bg-slate-900/90 p-2.5 text-left transition-colors hover:border-amber-400/60 hover:bg-slate-900"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-1.5">
                      <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-black text-amber-300">
                        {comp.tier}
                      </span>
                      <span className="truncate text-xs font-bold text-slate-100">{comp.name}</span>
                    </div>
                    <span className="shrink-0 rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-300">
                      {reasonLabel}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-1">
                    {matchedChampions.map((mc) => {
                      const ch = championById.get(mc.championId);
                      if (!ch) return null;
                      return (
                        <span
                          key={mc.championId}
                          className="rounded border border-emerald-500/40 bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-200"
                        >
                          ✓ {ch.name}
                        </span>
                      );
                    })}
                    {matchedItems.slice(0, 3).map((m, i) => {
                      const item = completedById.get(m.itemId);
                      const champ = championById.get(m.championId);
                      if (!item) return null;
                      return (
                        <span
                          key={`${m.itemId}-${m.championId}-${i}`}
                          className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${
                            m.role === 'carry'
                              ? 'bg-amber-500/15 text-amber-200'
                              : 'bg-cyan-500/15 text-cyan-200'
                          }`}
                        >
                          {item.name} → {champ?.name ?? ''}
                        </span>
                      );
                    })}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Completed Items / Recipe lookup table */}
      <div className="rounded-xl border border-slate-800 bg-[#111827] p-3.5">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-100">
              {totalSelectedComponents >= 2
                ? `Đồ hoàn chỉnh ghép được (${displayedItems.length})`
                : `Bảng tra cứu công thức ghép đồ (${displayedItems.length})`}
            </h3>
            {!compactMode && (
              <p className="text-[11px] text-slate-400">
                Bấm vào bất kỳ món đồ nào để xem tướng &amp; đội hình đang dùng tốt nhất.
              </p>
            )}
          </div>
          <input
            type="search"
            value={itemSearch}
            onChange={(e) => setItemSearch(e.target.value)}
            placeholder="Tìm tên đồ, mảnh, hoặc hiệu ứng..."
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-slate-100 placeholder-slate-500 focus:border-amber-400 focus:outline-none sm:w-64"
            aria-label="Tìm kiếm trang bị"
          />
        </div>

        {totalSelectedComponents === 1 && (
          <div className="mt-2.5 rounded-lg border border-sky-500/30 bg-sky-950/30 px-3 py-2 text-xs text-sky-200">
            Hãy chọn thêm ít nhất 1 mảnh nữa (hoặc bấm <strong>+</strong> trên mảnh vừa chọn) để lọc
            đồ ghép được ngay!
          </div>
        )}

        <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {displayedItems.map((item) => {
            const compA = componentById.get(item.recipe[0]);
            const compB = componentById.get(item.recipe[1]);

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectItem(item)}
                className="flex flex-col justify-between gap-1.5 rounded-lg border border-slate-800 bg-slate-900/80 p-2.5 text-left transition-colors hover:border-amber-400/60 hover:bg-slate-900"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="truncate text-xs font-bold text-slate-100">{item.name}</div>
                    <div className="mt-1 flex items-center gap-1 text-[10px] text-slate-400">
                      {compA && <ComponentIcon component={compA} size="xs" />}
                      <span>{compA?.shortName}</span>
                      <span className="text-slate-600">+</span>
                      {compB && <ComponentIcon component={compB} size="xs" />}
                      <span>{compB?.shortName}</span>
                    </div>
                  </div>
                  <div className="flex shrink-0 flex-wrap justify-end gap-1">
                    {item.tags.slice(0, 2).map((tag) => (
                      <span
                        key={tag}
                        className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-300"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
                {!compactMode && (
                  <p className="line-clamp-2 text-[11px] leading-snug text-slate-400">
                    {item.summary}
                  </p>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
