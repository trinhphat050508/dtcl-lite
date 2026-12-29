import type { Champion, Comp, CompletedItem, Tier, Trait } from '../lib/types';
import { UnitAvatar } from './UnitAvatar';
import { CompletedItemChip } from './ItemBadge';

const TIER_BADGE: Record<Tier, string> = {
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
  const orderedUnits = [...comp.units].sort((a, b) => {
    const rank = { carry: 0, tank: 1, support: 2 };
    return rank[a.role] - rank[b.role];
  });

  const primaryCarry = comp.units.find((u) => u.role === 'carry');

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
        compactMode ? 'p-2.5' : 'p-3.5'
      } ${
        isCompared
          ? 'border-emerald-400/80 bg-[#121e2b]'
          : 'border-slate-800 bg-[#111827] hover:border-amber-500/50 hover:bg-[#141d2e]'
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <span
            className={`inline-flex shrink-0 items-center justify-center rounded-lg border font-black ${
              compactMode ? 'h-7 w-7 text-xs' : 'h-8 w-8 text-sm'
            } ${TIER_BADGE[comp.tier]}`}
          >
            {comp.tier}
          </span>
          <div>
            <h3 className="text-sm font-bold text-slate-100 sm:text-base">{comp.name}</h3>
            {!compactMode && (
              <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-400">
                <span className="rounded bg-slate-800 px-1.5 py-0.5 font-medium text-slate-300">
                  {comp.playstyle}
                </span>
                <span className="rounded bg-slate-800 px-1.5 py-0.5 text-slate-300">
                  {comp.difficulty}
                </span>
                {comp.avgPlace !== undefined && (
                  <span className="text-emerald-300/90">TB #{comp.avgPlace.toFixed(2)}</span>
                )}
                {comp.winRate !== undefined && (
                  <span className="text-amber-300/90">Top 1: {comp.winRate.toFixed(1)}%</span>
                )}
              </div>
            )}
          </div>
        </div>

        <div
          className="flex flex-wrap items-center gap-1.5"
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

      <div className={`${compactMode ? 'mt-2 gap-1.5' : 'mt-3 gap-2'} flex flex-wrap items-start`}>
        {orderedUnits.map((unit) => {
          const champ = championById.get(unit.championId);
          if (!champ) return null;
          return (
            <UnitAvatar
              key={unit.championId}
              champion={champ}
              size={compactMode ? 'sm' : 'md'}
              role={unit.role}
              starLevel={unit.starLevel}
              showName={!compactMode}
            />
          );
        })}
      </div>

      {primaryCarry && primaryCarry.items.length > 0 && (
        <div
          className={`${compactMode ? 'mt-2 pt-2' : 'mt-3 pt-2.5'} flex flex-wrap items-center gap-1.5 border-t border-slate-800/80`}
          onClick={(e) => e.stopPropagation()}
        >
          <span className="text-[11px] font-semibold text-amber-300">
            Đồ {championById.get(primaryCarry.championId)?.name ?? 'Carry'}:
          </span>
          {primaryCarry.items.map((itemId, idx) => {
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
      )}
    </article>
  );
}
