import { useMemo } from 'react';
import { getCompGoldCost } from '../lib/metaAnalytics';
import type { Champion, Comp, CompletedItem, Tier, Trait } from '../lib/types';
import { UnitAvatar } from './UnitAvatar';
import { MiniItemIcon } from './ItemBadge';

const TIER_BADGE: Record<Tier, string> = {
  'S+': 'border-rose-400/80 bg-rose-500/20 text-rose-200',
  S: 'border-amber-400/70 bg-amber-500/20 text-amber-300',
  A: 'border-emerald-400/70 bg-emerald-500/15 text-emerald-300',
  B: 'border-sky-400/70 bg-sky-500/15 text-sky-300',
};

interface CompCardProps {
  comp: Comp;
  championById: ReadonlyMap<string, Champion>;
  traitById: ReadonlyMap<string, Trait>;
  completedById: ReadonlyMap<string, CompletedItem>;
  compactMode: boolean;
  isCompared: boolean;
  compareDisabled: boolean;
  onToggleCompare: (compId: string) => void;
  onSelectComp: (comp: Comp) => void;
  onSelectItem: (item: CompletedItem) => void;
}

export function CompCard({
  comp,
  championById,
  traitById,
  completedById,
  compactMode,
  isCompared,
  compareDisabled,
  onToggleCompare,
  onSelectComp,
  onSelectItem,
}: CompCardProps) {
  const orderedUnits = useMemo(() => {
    const rank = { carry: 0, tank: 1, support: 2 };
    return [...comp.units].sort((a, b) => rank[a.role] - rank[b.role]);
  }, [comp.units]);

  const goldCost = useMemo(
    () => getCompGoldCost(comp, championById),
    [comp, championById],
  );

  const avgColor =
    comp.avgPlacement <= 3.9
      ? 'text-emerald-300'
      : comp.avgPlacement <= 4.35
        ? 'text-amber-300'
        : 'text-slate-300';

  return (
    <article
      onClick={() => onSelectComp(comp)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelectComp(comp);
        }
      }}
      role="button"
      tabIndex={0}
      className={`cursor-pointer rounded-xl border transition-colors focus:outline-none focus:ring-2 focus:ring-amber-400/60 ${
        compactMode ? 'p-2.5' : 'p-3'
      } ${
        isCompared
          ? 'border-emerald-400/80 bg-[#121e2b]'
          : 'border-slate-800 bg-[#111827] hover:border-amber-500/50 hover:bg-[#141d2e]'
      }`}
    >
      {/* Top row: Tier + Name + Meta badges + Traits + Pivot button */}
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <span
            className={`inline-flex shrink-0 items-center justify-center rounded-lg border font-black ${
              compactMode ? 'h-7 w-7 text-[11px]' : 'h-8 w-8 text-xs'
            } ${TIER_BADGE[comp.tier]}`}
          >
            {comp.tier}
          </span>
          <div className="min-w-0">
            <h3 className="truncate text-sm font-bold text-slate-100 sm:text-[15px]">
              {comp.name}
            </h3>
            {!compactMode && (
              <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-400">
                <span className="rounded bg-slate-800 px-1.5 py-0.5 font-medium text-sky-200">
                  {comp.playstyle}
                </span>
                <span className="rounded bg-slate-800 px-1.5 py-0.5 text-slate-300">
                  {comp.difficulty}
                </span>
                <span
                  className="rounded bg-amber-500/10 px-1.5 py-0.5 font-semibold text-amber-300"
                  title="Ước tính tổng giá vàng đội hình hoàn chỉnh"
                >
                  ~{goldCost} vàng
                </span>
              </div>
            )}
          </div>
        </div>

        <div
          className="flex flex-wrap items-center gap-1"
          onClick={(e) => e.stopPropagation()}
        >
          {!compactMode &&
            comp.coreTraits.map((ct) => {
              const trait = traitById.get(ct.traitId);
              if (!trait) return null;
              return (
                <span
                  key={ct.traitId}
                  className="rounded-md border border-slate-700/80 bg-slate-900 px-1.5 py-0.5 text-[11px] font-medium text-slate-300"
                >
                  <span className="font-bold text-amber-300">{ct.count}</span> {trait.name}
                </span>
              );
            })}

          <button
            type="button"
            disabled={compareDisabled && !isCompared}
            onClick={() => onToggleCompare(comp.id)}
            aria-pressed={isCompared}
            title={
              compareDisabled && !isCompared
                ? 'Đã chọn đủ 2 đội hình để so sánh'
                : 'Chọn đội hình này để so sánh xoay bài (Pivot Mode)'
            }
            className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold transition-colors ${
              isCompared
                ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                : compareDisabled
                  ? 'cursor-not-allowed border-slate-800 bg-slate-900/50 text-slate-600'
                  : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-emerald-400/70 hover:text-emerald-200'
            }`}
          >
            {isCompared ? '✓ So sánh' : 'So sánh'}
          </button>
        </div>
      </div>

      {/* Main content row: Units (with 3 BiS item icons directly under Carry/Tank) + 4 compact stats */}
      <div
        className={`${compactMode ? 'mt-2' : 'mt-2.5'} flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between`}
      >
        <div
          className={`flex flex-wrap items-start ${compactMode ? 'gap-1.5' : 'gap-2'}`}
          onClick={(e) => e.stopPropagation()}
        >
          {orderedUnits.map((unit) => {
            const champ = championById.get(unit.championId);
            if (!champ) return null;
            const showBiS = (unit.role === 'carry' || unit.role === 'tank') && unit.items.length > 0;

            return (
              <div key={unit.championId} className="flex flex-col items-center">
                <div onClick={() => onSelectComp(comp)}>
                  <UnitAvatar
                    champion={champ}
                    size={compactMode ? 'sm' : 'md'}
                    role={unit.role}
                    starLevel={unit.starLevel}
                    showName={!compactMode}
                  />
                </div>
                {showBiS && (
                  <div className="mt-0.5 flex items-center justify-center gap-0.5">
                    {unit.items.slice(0, 3).map((itemId, idx) => {
                      const item = completedById.get(itemId);
                      if (!item) return null;
                      return (
                        <MiniItemIcon
                          key={`${itemId}-${idx}`}
                          item={item}
                          onClick={() => onSelectItem(item)}
                        />
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* 4 compact stat columns: TB | TL chọn | Top 1 | Top 4 */}
        <div className="grid shrink-0 grid-cols-4 gap-1.5 rounded-lg border border-slate-800/90 bg-slate-950/70 px-2 py-1.5 text-center lg:min-w-[232px]">
          <div>
            <div className="text-[10px] text-slate-500">TB</div>
            <div className={`text-xs font-extrabold ${avgColor}`}>
              #{comp.avgPlacement.toFixed(2)}
            </div>
          </div>
          <div>
            <div className="text-[10px] text-slate-500">TL chọn</div>
            <div className="text-xs font-bold text-slate-200">{comp.pickRate.toFixed(1)}%</div>
          </div>
          <div>
            <div className="text-[10px] text-slate-500">Top 1</div>
            <div className="text-xs font-bold text-amber-300">{comp.top1Rate.toFixed(1)}%</div>
          </div>
          <div>
            <div className="text-[10px] text-slate-500">Top 4</div>
            <div className="text-xs font-bold text-emerald-300">{comp.top4Rate.toFixed(1)}%</div>
          </div>
        </div>
      </div>
    </article>
  );
}
