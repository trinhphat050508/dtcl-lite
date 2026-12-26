import { useEffect } from 'react';
import type { Champion, Comp, CompletedItem, Trait } from '../lib/types';
import { HexBoard } from './HexBoard';
import { UnitAvatar } from './UnitAvatar';
import { CompletedItemChip } from './ItemBadge';

interface CompDetailModalProps {
  comp: Comp;
  championById: ReadonlyMap<string, Champion>;
  traitById: ReadonlyMap<string, Trait>;
  completedById: ReadonlyMap<string, CompletedItem>;
  onClose: () => void;
  onSelectItem: (item: CompletedItem) => void;
}

export function CompDetailModal({
  comp,
  championById,
  traitById,
  completedById,
  onClose,
  onSelectItem,
}: CompDetailModalProps) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const carries = comp.units.filter((u) => u.role === 'carry');
  const tanks = comp.units.filter((u) => u.role === 'tank');
  const supports = comp.units.filter((u) => u.role === 'support');

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Chi tiết đội hình ${comp.name}`}
      onClick={onClose}
    >
      <div
        className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-t-2xl border border-slate-700 bg-[#111827] p-4 sm:rounded-2xl sm:p-5"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-amber-500/20 px-2 py-0.5 text-xs font-black text-amber-300">
                Tier {comp.tier}
              </span>
              <h2 className="text-base font-bold text-slate-100 sm:text-lg">{comp.name}</h2>
            </div>
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs text-slate-400">
              <span className="rounded bg-slate-800 px-2 py-0.5 text-slate-200">{comp.playstyle}</span>
              <span className="rounded bg-slate-800 px-2 py-0.5 text-slate-200">
                Độ khó: {comp.difficulty}
              </span>
              {comp.avgPlace !== undefined && (
                <span className="text-emerald-300">Hạng TB: #{comp.avgPlace.toFixed(2)}</span>
              )}
              {comp.winRate !== undefined && (
                <span className="text-amber-300">Tỉ lệ Top 1: {comp.winRate.toFixed(1)}%</span>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1 text-xs font-semibold text-slate-200 hover:bg-slate-700"
            aria-label="Đóng chi tiết đội hình"
          >
            Đóng ✕
          </button>
        </div>

        {/* Core traits */}
        <div className="mt-3 flex flex-wrap gap-1.5">
          {comp.coreTraits.map((ct) => {
            const trait = traitById.get(ct.traitId);
            if (!trait) return null;
            return (
              <div
                key={ct.traitId}
                className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs"
              >
                <span className="font-bold text-amber-300">{ct.count}</span>
                <span className="font-semibold text-slate-100">{trait.name}</span>
                <span className="text-[10px] text-slate-500">
                  ({trait.breakpoints.join('/')})
                </span>
              </div>
            );
          })}
        </div>

        {/* Carry & Tank BiS breakdown */}
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <section className="rounded-xl border border-amber-500/30 bg-[#0d1422] p-3">
            <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-amber-300">
              Carry chính &amp; Đồ chuẩn
            </h3>
            <div className="space-y-2.5">
              {carries.map((unit) => {
                const champ = championById.get(unit.championId);
                if (!champ) return null;
                return (
                  <div key={unit.championId} className="flex items-start gap-2.5">
                    <UnitAvatar
                      champion={champ}
                      size="md"
                      role="carry"
                      starLevel={unit.starLevel}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold text-slate-100">
                        {champ.name}{' '}
                        <span className="font-normal text-slate-400">({champ.cost}v)</span>
                      </div>
                      <div className="mt-1 flex flex-wrap gap-1">
                        {unit.items.map((itemId, idx) => {
                          const item = completedById.get(itemId);
                          if (!item) return null;
                          return (
                            <CompletedItemChip
                              key={`${itemId}-${idx}`}
                              item={item}
                              compact
                              onClick={() => onSelectItem(item)}
                            />
                          );
                        })}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="rounded-xl border border-cyan-500/30 bg-[#0d1422] p-3">
            <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-cyan-300">
              Tank chính &amp; Chống chịu
            </h3>
            <div className="space-y-2.5">
              {tanks.map((unit) => {
                const champ = championById.get(unit.championId);
                if (!champ) return null;
                return (
                  <div key={unit.championId} className="flex items-start gap-2.5">
                    <UnitAvatar
                      champion={champ}
                      size="md"
                      role="tank"
                      starLevel={unit.starLevel}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold text-slate-100">
                        {champ.name}{' '}
                        <span className="font-normal text-slate-400">({champ.cost}v)</span>
                      </div>
                      <div className="mt-1 flex flex-wrap gap-1">
                        {unit.items.length > 0 ? (
                          unit.items.map((itemId, idx) => {
                            const item = completedById.get(itemId);
                            if (!item) return null;
                            return (
                              <CompletedItemChip
                                key={`${itemId}-${idx}`}
                                item={item}
                                compact
                                onClick={() => onSelectItem(item)}
                              />
                            );
                          })
                        ) : (
                          <span className="text-[11px] text-slate-500">Đồ tank thừa / kích hệ</span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        {/* Support units strip */}
        {supports.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-2 rounded-lg border border-slate-800 bg-slate-900/60 px-3 py-2">
            <span className="text-[11px] font-semibold text-slate-400">Tướng phụ kích hệ:</span>
            {supports.map((unit) => {
              const champ = championById.get(unit.championId);
              if (!champ) return null;
              return (
                <span
                  key={unit.championId}
                  className="rounded bg-slate-800 px-2 py-0.5 text-xs text-slate-200"
                >
                  {champ.name}
                </span>
              );
            })}
          </div>
        )}

        {/* 4x7 HTML/CSS Board */}
        <div className="mt-4">
          <HexBoard units={comp.units} championById={championById} />
        </div>

        {/* Early - Mid - Late Notes */}
        <div className="mt-4 grid gap-2.5 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-3">
            <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">
              Đầu trận (Vòng 2)
            </div>
            <p className="mt-1 text-xs leading-relaxed text-slate-300">{comp.notes.early}</p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-3">
            <div className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
              Giữa trận (Vòng 3–4)
            </div>
            <p className="mt-1 text-xs leading-relaxed text-slate-300">{comp.notes.mid}</p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-3">
            <div className="text-[11px] font-bold uppercase tracking-wider text-fuchsia-300">
              Cuối trận (Vòng 5+)
            </div>
            <p className="mt-1 text-xs leading-relaxed text-slate-300">{comp.notes.late}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
