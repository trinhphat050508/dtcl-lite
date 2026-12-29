import { useEffect, useMemo } from 'react';
import { compareComps } from '../lib/compCompare';
import { getCompAugmentTags } from '../lib/metaFreshness';
import type { AugmentCategory, Champion, Comp, CompletedItem, Trait } from '../lib/types';
import { HexBoard } from './HexBoard';
import { CompletedItemChip } from './ItemBadge';
import { UnitAvatar } from './UnitAvatar';

const AUGMENT_STYLE: Record<AugmentCategory, string> = {
  'Kinh tế': 'border-amber-500/50 bg-amber-500/15 text-amber-200',
  'Trang bị': 'border-sky-500/50 bg-sky-500/15 text-sky-200',
  'Giao tranh': 'border-rose-500/50 bg-rose-500/15 text-rose-200',
};

interface CompCompareModalProps {
  compA: Comp;
  compB: Comp;
  championById: ReadonlyMap<string, Champion>;
  traitById: ReadonlyMap<string, Trait>;
  completedById: ReadonlyMap<string, CompletedItem>;
  compactMode: boolean;
  onClose: () => void;
  onSelectItem: (item: CompletedItem) => void;
}

export function CompCompareModal({
  compA,
  compB,
  championById,
  traitById,
  completedById,
  compactMode,
  onClose,
  onSelectItem,
}: CompCompareModalProps) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const diff = useMemo(() => compareComps(compA, compB), [compA, compB]);

  const renderCompColumn = (comp: Comp) => {
    const augmentTags = getCompAugmentTags(comp);
    const orderedUnits = [...comp.units].sort((a, b) => {
      const rank = { carry: 0, tank: 1, support: 2 };
      return rank[a.role] - rank[b.role];
    });
    const itemizedUnits = orderedUnits.filter((u) => u.items.length > 0);

    return (
      <div className="flex flex-col gap-3 rounded-xl border border-slate-800 bg-[#0d1422] p-3">
        <div>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[11px] font-black text-amber-300">
              Tier {comp.tier}
            </span>
            <h3 className="text-sm font-bold text-slate-100">{comp.name}</h3>
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-400">
            <span className="rounded bg-slate-800 px-1.5 py-0.5 text-slate-200">{comp.playstyle}</span>
            {augmentTags.map((tag) => (
              <span
                key={tag}
                className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold ${AUGMENT_STYLE[tag]}`}
              >
                Lõi: {tag}
              </span>
            ))}
          </div>
        </div>

        {/* Traits */}
        <div className="flex flex-wrap gap-1">
          {comp.coreTraits.map((ct) => {
            const tr = traitById.get(ct.traitId);
            if (!tr) return null;
            const isShared = diff.sharedTraitIds.includes(ct.traitId);
            return (
              <span
                key={ct.traitId}
                className={`rounded border px-1.5 py-0.5 text-[11px] ${
                  isShared
                    ? 'border-emerald-400/70 bg-emerald-500/15 text-emerald-200'
                    : 'border-slate-700 bg-slate-900 text-slate-300'
                }`}
              >
                <strong>{ct.count}</strong> {tr.name}
              </span>
            );
          })}
        </div>

        {/* Units with shared highlight */}
        <div>
          <div className="mb-1.5 text-[11px] font-semibold text-slate-400">
            Đội hình (viền xanh lá = tướng dùng chung)
          </div>
          <div className="flex flex-wrap gap-1.5">
            {orderedUnits.map((u) => {
              const champ = championById.get(u.championId);
              if (!champ) return null;
              const isShared = diff.sharedChampionIdSet.has(u.championId);
              return (
                <div
                  key={u.championId}
                  className={`rounded-lg p-1 ${
                    isShared
                      ? 'border border-emerald-400/80 bg-emerald-500/15'
                      : 'border border-transparent bg-slate-900/50'
                  }`}
                >
                  <UnitAvatar
                    champion={champ}
                    size="sm"
                    role={u.role}
                    starLevel={u.starLevel}
                    showName
                  />
                </div>
              );
            })}
          </div>
        </div>

        {/* Key Items with shared highlight */}
        <div>
          <div className="mb-1.5 text-[11px] font-semibold text-slate-400">
            Đồ chuẩn (viền vàng = đồ dùng chung dễ xoay bài)
          </div>
          <div className="space-y-1.5">
            {itemizedUnits.map((u) => {
              const champ = championById.get(u.championId);
              if (!champ) return null;
              return (
                <div key={u.championId} className="flex flex-wrap items-center gap-1">
                  <span className="min-w-[70px] truncate text-[11px] font-semibold text-slate-200">
                    {champ.name}:
                  </span>
                  {u.items.map((itemId, idx) => {
                    const item = completedById.get(itemId);
                    if (!item) return null;
                    return (
                      <CompletedItemChip
                        key={`${itemId}-${idx}`}
                        item={item}
                        compact
                        highlight={diff.sharedItemIdSet.has(itemId)}
                        onClick={() => onSelectItem(item)}
                      />
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>

        {!compactMode && <HexBoard units={comp.units} championById={championById} />}
      </div>
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 p-0 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="So sánh 2 đội hình để xoay bài"
      onClick={onClose}
    >
      <div
        className="max-h-[92vh] w-full max-w-5xl overflow-y-auto rounded-t-2xl border border-slate-700 bg-[#111827] p-4 sm:rounded-2xl sm:p-5"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-2 border-b border-slate-800 pb-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-bold text-slate-100">So sánh xoay bài (Pivot Mode)</h2>
              <span className="rounded-md border border-emerald-500/50 bg-emerald-500/15 px-2 py-0.5 text-xs font-bold text-emerald-300">
                Độ mượt xoay bài: {diff.pivotScore}%
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-400">
              Đối chiếu tướng &amp; trang bị dùng chung giữa 2 khung bài để xoay đội hình không kẹt đồ.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1 text-xs font-semibold text-slate-200 hover:bg-slate-700"
          >
            Đóng ✕
          </button>
        </div>

        {/* Shared summary strip */}
        <div className="mt-3 grid gap-2.5 rounded-xl border border-slate-800 bg-slate-900/80 p-3 sm:grid-cols-2">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">
              Tướng dùng chung ({diff.sharedChampions.length})
            </div>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {diff.sharedChampions.length === 0 ? (
                <span className="text-xs text-slate-500">Không trùng tướng nào</span>
              ) : (
                diff.sharedChampions.map((u) => {
                  const champ = championById.get(u.championId);
                  if (!champ) return null;
                  return (
                    <span
                      key={u.championId}
                      className="rounded-md border border-emerald-500/50 bg-emerald-500/15 px-2 py-0.5 text-xs font-semibold text-emerald-200"
                    >
                      {champ.name}
                    </span>
                  );
                })
              )}
            </div>
          </div>

          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
              Trang bị dùng chung ({diff.sharedItemIds.length})
            </div>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {diff.sharedItemIds.length === 0 ? (
                <span className="text-xs text-slate-500">Chưa trùng món đồ hoàn chỉnh nào</span>
              ) : (
                diff.sharedItemIds.map((itemId) => {
                  const item = completedById.get(itemId);
                  if (!item) return null;
                  return (
                    <CompletedItemChip
                      key={itemId}
                      item={item}
                      compact
                      highlight
                      onClick={() => onSelectItem(item)}
                    />
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Side-by-side columns (stacks vertically on mobile) */}
        <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
          {renderCompColumn(compA)}
          {renderCompColumn(compB)}
        </div>
      </div>
    </div>
  );
}
