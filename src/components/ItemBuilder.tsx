import { useMemo, useState } from 'react';
import {
  getCraftableItems,
  normalizeText,
  recommendCompsForItems,
  type ComponentCounts,
} from '../lib/itemMatcher';
import type { BaseComponent, Champion, Comp, CompletedItem } from '../lib/types';
import { ComponentIcon } from './ItemBadge';

interface ItemBuilderProps {
  components: readonly BaseComponent[];
  completedItems: readonly CompletedItem[];
  comps: readonly Comp[];
  componentById: ReadonlyMap<string, BaseComponent>;
  championById: ReadonlyMap<string, Champion>;
  completedById: ReadonlyMap<string, CompletedItem>;
  ownedComponents: ComponentCounts;
  onOwnedChange: (next: ComponentCounts | ((prev: ComponentCounts) => ComponentCounts)) => void;
  onSelectItem: (item: CompletedItem) => void;
  onSelectComp: (comp: Comp) => void;
}

export function ItemBuilder({
  components,
  completedItems,
  comps,
  componentById,
  championById,
  completedById,
  ownedComponents,
  onOwnedChange,
  onSelectItem,
  onSelectComp,
}: ItemBuilderProps) {
  const [itemSearch, setItemSearch] = useState('');

  const totalSelected = useMemo(
    () => Object.values(ownedComponents).reduce((sum, n) => sum + n, 0),
    [ownedComponents],
  );

  const craftableItems = useMemo(
    () => getCraftableItems(completedItems, ownedComponents),
    [completedItems, ownedComponents],
  );

  const craftableSet = useMemo(
    () => new Set(craftableItems.map((item) => item.id)),
    [craftableItems],
  );

  const recommendedComps = useMemo(
    () => recommendCompsForItems(comps, craftableSet).slice(0, 5),
    [comps, craftableSet],
  );

  const displayedItems = useMemo(() => {
    const baseList = totalSelected >= 2 ? craftableItems : completedItems;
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
  }, [totalSelected, craftableItems, completedItems, itemSearch, componentById]);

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

  const clearAll = () => onOwnedChange({});

  return (
    <section className="space-y-4" aria-label="Công cụ ghép đồ và gợi ý đội hình">
      {/* Component picker */}
      <div className="rounded-xl border border-slate-800 bg-[#111827] p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-slate-100">
              Chọn mảnh trang bị đang có
            </h2>
            <p className="text-[11px] text-slate-400">
              Tick từ 2 mảnh để lọc đồ ghép được &amp; gợi ý đội hình phù hợp. Bấm{' '}
              <strong className="text-slate-200">+</strong> nếu bạn có 2 mảnh giống nhau.
            </p>
          </div>
          {totalSelected > 0 && (
            <button
              type="button"
              onClick={clearAll}
              className="rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1 text-xs font-semibold text-amber-300 hover:bg-slate-700"
            >
              Xóa hết ({totalSelected})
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

      {/* Reverse comp recommendations (shown when 2+ components selected) */}
      {totalSelected >= 2 && (
        <div className="rounded-xl border border-amber-500/35 bg-[#111827] p-3.5">
          <div className="mb-2.5 flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-amber-300">
              Đội hình hợp nhất với mảnh của bạn ({recommendedComps.length})
            </h3>
            <span className="text-[11px] text-slate-400">Ưu tiên đồ Carry &amp; Tank chính</span>
          </div>

          {recommendedComps.length === 0 ? (
            <p className="text-xs text-slate-400">
              Chưa có đội hình nào trùng khớp trực tiếp với các món đồ ghép được từ mảnh hiện tại.
            </p>
          ) : (
            <div className="grid gap-2 sm:grid-cols-2">
              {recommendedComps.map(({ comp, matchedItems, uniqueMatchedItemIds }) => (
                <button
                  key={comp.id}
                  type="button"
                  onClick={() => onSelectComp(comp)}
                  className="flex flex-col gap-1.5 rounded-lg border border-slate-800 bg-slate-900/90 p-2.5 text-left transition-colors hover:border-amber-400/60 hover:bg-slate-900"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-black text-amber-300">
                        {comp.tier}
                      </span>
                      <span className="truncate text-xs font-bold text-slate-100">{comp.name}</span>
                    </div>
                    <span className="shrink-0 text-[11px] font-semibold text-emerald-300">
                      {uniqueMatchedItemIds.length} món khớp
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {matchedItems.slice(0, 4).map((m, i) => {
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
              {totalSelected >= 2
                ? `Đồ hoàn chỉnh ghép được (${displayedItems.length})`
                : `Bảng tra cứu công thức ghép đồ (${displayedItems.length})`}
            </h3>
            <p className="text-[11px] text-slate-400">
              Bấm vào bất kỳ món đồ nào để xem tướng &amp; đội hình đang dùng tốt nhất.
            </p>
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

        {totalSelected === 1 && (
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
                className="flex flex-col justify-between gap-2 rounded-lg border border-slate-800 bg-slate-900/80 p-2.5 text-left transition-colors hover:border-amber-400/60 hover:bg-slate-900"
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
                <p className="line-clamp-2 text-[11px] leading-snug text-slate-400">
                  {item.summary}
                </p>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
