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
  onSelectComp: (comp: Comp) => void;
  onSelectItem: (item: CompletedItem) => void;
}

export function CompCard({
  comp,
  championById,
  traitById,
  completedById,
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
      className="cursor-pointer rounded-xl border border-slate-800 bg-[#111827] p-3.5 transition-colors hover:border-amber-500/50 hover:bg-[#141d2e] focus:outline-none focus:ring-2 focus:ring-amber-400/60"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span
            className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border text-sm font-black ${TIER_BADGE[comp.tier]}`}
          >
            {comp.tier}
          </span>
          <div>
            <h3 className="text-sm font-bold text-slate-100 sm:text-base">{comp.name}</h3>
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
          </div>
        </div>

        <div className="flex flex-wrap gap-1">
          {comp.coreTraits.map((ct) => {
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
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-start gap-2">
        {orderedUnits.map((unit) => {
          const champ = championById.get(unit.championId);
          if (!champ) return null;
          return (
            <UnitAvatar
              key={unit.championId}
              champion={champ}
              size="md"
              role={unit.role}
              starLevel={unit.starLevel}
              showName
            />
          );
        })}
      </div>

      {primaryCarry && primaryCarry.items.length > 0 && (
        <div
          className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-slate-800/80 pt-2.5"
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
