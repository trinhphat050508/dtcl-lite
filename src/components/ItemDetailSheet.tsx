import { useEffect, useMemo } from 'react';
import { findBestHoldersForItem } from '../lib/itemMatcher';
import type { BaseComponent, Champion, Comp, CompletedItem } from '../lib/types';
import { ComponentIcon } from './ItemBadge';
import { UnitAvatar } from './UnitAvatar';

interface ItemDetailSheetProps {
  item: CompletedItem;
  comps: readonly Comp[];
  componentById: ReadonlyMap<string, BaseComponent>;
  championById: ReadonlyMap<string, Champion>;
  onClose: () => void;
  onSelectComp: (comp: Comp) => void;
}

export function ItemDetailSheet({
  item,
  comps,
  componentById,
  championById,
  onClose,
  onSelectComp,
}: ItemDetailSheetProps) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const compA = componentById.get(item.recipe[0]);
  const compB = componentById.get(item.recipe[1]);

  const bestHolders = useMemo(() => findBestHoldersForItem(comps, item.id), [comps, item.id]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Chi tiết trang bị ${item.name}`}
      onClick={onClose}
    >
      <div
        className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-t-2xl border border-slate-700 bg-[#111827] p-4 sm:rounded-2xl sm:p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-2 border-b border-slate-800 pb-3">
          <div>
            <h2 className="text-base font-bold text-slate-100">{item.name}</h2>
            <div className="mt-1.5 flex items-center gap-1.5 text-xs text-slate-300">
              {compA && (
                <span className="inline-flex items-center gap-1 rounded bg-slate-800 px-2 py-0.5">
                  <ComponentIcon component={compA} size="xs" />
                  {compA.name}
                </span>
              )}
              <span className="font-bold text-slate-500">+</span>
              {compB && (
                <span className="inline-flex items-center gap-1 rounded bg-slate-800 px-2 py-0.5">
                  <ComponentIcon component={compB} size="xs" />
                  {compB.name}
                </span>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1 text-xs font-semibold text-slate-200 hover:bg-slate-700"
            aria-label="Đóng chi tiết trang bị"
          >
            Đóng ✕
          </button>
        </div>

        <p className="mt-3 text-xs leading-relaxed text-slate-300">{item.summary}</p>

        <div className="mt-2 flex flex-wrap gap-1">
          {item.tags.map((tag) => (
            <span
              key={tag}
              className="rounded bg-slate-800 px-2 py-0.5 text-[11px] font-medium text-amber-200"
            >
              {tag}
            </span>
          ))}
        </div>

        <div className="mt-4">
          <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-amber-300">
            Tướng &amp; Đội hình dùng tốt nhất ({bestHolders.length})
          </h3>

          {bestHolders.length === 0 ? (
            <p className="rounded-lg border border-slate-800 bg-slate-900/70 p-3 text-xs text-slate-400">
              Món đồ này hiện chưa nằm trong bộ đồ ưu tiên của các đội hình Meta hiện tại, phù hợp
              ghép linh hoạt đầu trận.
            </p>
          ) : (
            <div className="space-y-2">
              {bestHolders.map((entry, idx) => {
                const champ = championById.get(entry.championId);
                if (!champ) return null;
                return (
                  <button
                    key={`${entry.comp.id}-${entry.championId}-${idx}`}
                    type="button"
                    onClick={() => {
                      onClose();
                      onSelectComp(entry.comp);
                    }}
                    className="flex w-full items-center justify-between gap-2.5 rounded-lg border border-slate-800 bg-slate-900/80 p-2 text-left transition-colors hover:border-amber-400/60 hover:bg-slate-900"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <UnitAvatar champion={champ} size="sm" role={entry.role} />
                      <div className="min-w-0">
                        <div className="truncate text-xs font-bold text-slate-100">
                          {champ.name}{' '}
                          <span className="font-normal text-slate-400">
                            ({entry.role === 'carry' ? 'Carry chính' : entry.role === 'tank' ? 'Tank chính' : 'Tướng phụ'})
                          </span>
                        </div>
                        <div className="truncate text-[11px] text-slate-400">
                          {entry.comp.name}
                        </div>
                      </div>
                    </div>
                    <span className="shrink-0 rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-black text-amber-300">
                      Tier {entry.comp.tier}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
