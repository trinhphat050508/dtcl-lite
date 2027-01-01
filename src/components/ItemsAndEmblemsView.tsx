import { useMemo, useState } from 'react';
import { normalizeText } from '../lib/itemMatcher';
import { findBestCompsForEmblem } from '../lib/metaAnalytics';
import type {
  BaseComponent,
  Champion,
  Comp,
  CompletedItem,
  EmblemItem,
  Trait,
} from '../lib/types';
import { ComponentIcon } from './ItemBadge';

type SectionMode = 'all' | 'recipes' | 'emblems';
type EmblemFilter = 'all' | 'Spatula' | 'FryingPan' | 'uncraftable';

interface ItemsAndEmblemsViewProps {
  searchQuery: string;
  components: readonly BaseComponent[];
  completedItems: readonly CompletedItem[];
  emblems: readonly EmblemItem[];
  comps: readonly Comp[];
  componentById: ReadonlyMap<string, BaseComponent>;
  championById: ReadonlyMap<string, Champion>;
  traitById: ReadonlyMap<string, Trait>;
  compactMode: boolean;
  onSelectItem: (item: CompletedItem) => void;
  onSelectComp: (comp: Comp) => void;
}

export function ItemsAndEmblemsView({
  searchQuery,
  components,
  completedItems,
  emblems,
  comps,
  componentById,
  championById,
  traitById,
  compactMode,
  onSelectItem,
  onSelectComp,
}: ItemsAndEmblemsViewProps) {
  const [section, setSection] = useState<SectionMode>('all');
  const [selectedComponentId, setSelectedComponentId] = useState<string | null>(null);
  const [emblemFilter, setEmblemFilter] = useState<EmblemFilter>('all');

  const normalizedQ = useMemo(() => normalizeText(searchQuery), [searchQuery]);

  const filteredItems = useMemo(() => {
    return completedItems.filter((item) => {
      if (selectedComponentId && !item.recipe.includes(selectedComponentId)) {
        return false;
      }
      if (!normalizedQ) return true;
      if (normalizeText(item.name).includes(normalizedQ)) return true;
      if (normalizeText(item.summary).includes(normalizedQ)) return true;
      if (item.tags.some((t) => normalizeText(t).includes(normalizedQ))) return true;
      return item.recipe.some((cid) => {
        const comp = componentById.get(cid);
        return comp
          ? normalizeText(comp.name).includes(normalizedQ) ||
              normalizeText(comp.shortName).includes(normalizedQ)
          : false;
      });
    });
  }, [completedItems, selectedComponentId, normalizedQ, componentById]);

  const filteredEmblems = useMemo(() => {
    return emblems.filter((em) => {
      if (emblemFilter === 'Spatula' && (!em.craftable || em.baseItem !== 'Spatula')) return false;
      if (emblemFilter === 'FryingPan' && (!em.craftable || em.baseItem !== 'FryingPan')) {
        return false;
      }
      if (emblemFilter === 'uncraftable' && em.craftable) return false;
      if (selectedComponentId && em.componentId !== selectedComponentId) return false;

      if (!normalizedQ) return true;
      if (normalizeText(em.name).includes(normalizedQ)) return true;
      if (normalizeText(em.summary).includes(normalizedQ)) return true;
      const tr = traitById.get(em.traitId);
      if (tr && normalizeText(tr.name).includes(normalizedQ)) return true;
      if (em.componentId) {
        const comp = componentById.get(em.componentId);
        if (
          comp &&
          (normalizeText(comp.name).includes(normalizedQ) ||
            normalizeText(comp.shortName).includes(normalizedQ))
        ) {
          return true;
        }
      }
      return false;
    });
  }, [emblems, emblemFilter, selectedComponentId, normalizedQ, traitById, componentById]);

  const emblemBestComps = useMemo(() => {
    const map = new Map<string, Comp[]>();
    for (const em of filteredEmblems) {
      map.set(em.id, findBestCompsForEmblem(comps, em, championById));
    }
    return map;
  }, [filteredEmblems, comps, championById]);

  return (
    <section className="space-y-4" aria-label="Bảng ghép đồ và Ghép Ấn tộc hệ">
      {/* Sub-navigation & 8-component quick filter */}
      <div className="rounded-xl border border-slate-800 bg-[#111827] p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'all', label: 'Tất cả' },
                { id: 'emblems', label: `Ghép Ấn nào? (${emblems.length})` },
                { id: 'recipes', label: `Công thức 8 mảnh (${completedItems.length})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSection(tab.id)}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                  section === tab.id
                    ? 'bg-amber-500 text-slate-950'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {selectedComponentId && (
            <button
              type="button"
              onClick={() => setSelectedComponentId(null)}
              className="text-xs font-semibold text-amber-300 hover:underline"
            >
              Bỏ lọc mảnh
            </button>
          )}
        </div>

        {/* 8 base components quick-filter strip */}
        <div className="mt-2.5 grid grid-cols-4 gap-1.5 sm:grid-cols-8">
          {components.map((comp) => {
            const active = selectedComponentId === comp.id;
            return (
              <button
                key={comp.id}
                type="button"
                onClick={() => setSelectedComponentId(active ? null : comp.id)}
                className={`flex flex-col items-center gap-1 rounded-lg border p-1.5 text-center transition-colors ${
                  active
                    ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                    : 'border-slate-800 bg-slate-900/80 text-slate-300 hover:border-slate-600'
                }`}
                title={`Lọc công thức dùng ${comp.name} (${comp.stat})`}
              >
                <ComponentIcon component={comp} size="sm" />
                <span className="w-full truncate text-[10px] font-semibold">{comp.shortName}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Dedicated "Ghép Ấn nào?" (Emblems) section */}
      {(section === 'all' || section === 'emblems') && (
        <div className="rounded-xl border border-amber-500/35 bg-[#111827] p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-amber-300">
                Ghép Ấn nào? ({filteredEmblems.length} Ấn mùa hiện tại)
              </h2>
              {!compactMode && (
                <p className="text-[11px] text-slate-400">
                  Xem công thức Xẻng Vàng / Chảo Vàng và đội hình tận dụng Ấn mạnh nhất hiện tại.
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1">
              {(
                [
                  { id: 'all', label: 'Tất cả' },
                  { id: 'Spatula', label: 'Xẻng Vàng' },
                  { id: 'FryingPan', label: 'Chảo Vàng' },
                  { id: 'uncraftable', label: 'Ấn không ghép' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setEmblemFilter(opt.id)}
                  className={`rounded-md px-2 py-1 text-[11px] font-semibold transition-colors ${
                    emblemFilter === opt.id
                      ? 'bg-amber-500 text-slate-950'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {filteredEmblems.length === 0 ? (
            <p className="mt-3 text-xs text-slate-400">
              Không có Ấn nào khớp với bộ lọc hoặc mảnh trang bị đang chọn.
            </p>
          ) : (
            <div className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {filteredEmblems.map((em) => {
                const trait = traitById.get(em.traitId);
                const comp = em.componentId ? componentById.get(em.componentId) : undefined;
                const bestComps = emblemBestComps.get(em.id) ?? [];

                return (
                  <div
                    key={em.id}
                    className="flex flex-col justify-between gap-2 rounded-lg border border-slate-800 bg-slate-900/90 p-2.5"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="truncate text-xs font-bold text-slate-100">{em.name}</div>
                          {trait && (
                            <div className="text-[10px] text-slate-400">
                              Mốc {trait.name}: {trait.breakpoints.join(' / ')}
                            </div>
                          )}
                        </div>
                        {em.craftable ? (
                          <span
                            className={`shrink-0 rounded border px-1.5 py-0.5 text-[10px] font-bold ${
                              em.baseItem === 'FryingPan'
                                ? 'border-orange-500/50 bg-orange-500/15 text-orange-200'
                                : 'border-amber-400/50 bg-amber-500/15 text-amber-200'
                            }`}
                          >
                            {em.baseItem === 'FryingPan' ? 'Chảo Vàng' : 'Xẻng Vàng'}
                          </span>
                        ) : (
                          <span className="shrink-0 rounded border border-fuchsia-500/40 bg-fuchsia-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-fuchsia-200">
                            Ấn Lõi / Sách
                          </span>
                        )}
                      </div>

                      {em.craftable && comp && (
                        <div className="mt-1.5 flex items-center gap-1 text-[11px] text-slate-300">
                          <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-semibold text-amber-200">
                            {em.baseItem === 'FryingPan' ? 'Chảo' : 'Xẻng'}
                          </span>
                          <span className="text-slate-500">+</span>
                          <ComponentIcon component={comp} size="xs" />
                          <span>{comp.shortName}</span>
                        </div>
                      )}

                      {!compactMode && (
                        <p className="mt-1.5 line-clamp-2 text-[11px] leading-snug text-slate-400">
                          {em.summary}
                        </p>
                      )}
                    </div>

                    {/* Best comps for this Emblem */}
                    <div className="border-t border-slate-800/80 pt-2">
                      <div className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-emerald-300">
                        Đội hình dùng tốt nhất
                      </div>
                      {bestComps.length === 0 ? (
                        <span className="text-[10px] text-slate-500">
                          Linh hoạt kích mốc phụ cuối trận
                        </span>
                      ) : (
                        <div className="flex flex-wrap gap-1">
                          {bestComps.slice(0, 3).map((c) => (
                            <button
                              key={c.id}
                              type="button"
                              onClick={() => onSelectComp(c)}
                              className="inline-flex items-center gap-1 rounded border border-slate-700 bg-slate-950 px-1.5 py-0.5 text-[10px] font-medium text-slate-200 hover:border-amber-400 hover:text-amber-200"
                            >
                              <span className="font-black text-amber-300">{c.tier}</span>
                              <span className="max-w-[130px] truncate">{c.name}</span>
                              <span className="text-emerald-300">#{c.avgPlacement.toFixed(1)}</span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* 8-component Completed Items Recipe Grid */}
      {(section === 'all' || section === 'recipes') && (
        <div className="rounded-xl border border-slate-800 bg-[#111827] p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-slate-100">
                Bảng công thức ghép đồ từ 8 mảnh ({filteredItems.length})
              </h2>
              {!compactMode && (
                <p className="text-[11px] text-slate-400">
                  Bấm vào bất kỳ món đồ nào để xem tướng &amp; đội hình đang dùng chuẩn nhất.
                </p>
              )}
            </div>
          </div>

          {filteredItems.length === 0 ? (
            <p className="mt-3 text-xs text-slate-400">
              Không tìm thấy trang bị phù hợp từ khóa hoặc mảnh đang chọn.
            </p>
          ) : (
            <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {filteredItems.map((item) => {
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
          )}
        </div>
      )}
    </section>
  );
}
