import { useMemo } from 'react';
import { getSpotlightComps } from '../lib/metaAnalytics';
import type { Champion, Comp } from '../lib/types';
import { UnitAvatar } from './UnitAvatar';

interface SpotlightStripProps {
  comps: readonly Comp[];
  championById: ReadonlyMap<string, Champion>;
  onSelectComp: (comp: Comp) => void;
}

export function SpotlightStrip({ comps, championById, onSelectComp }: SpotlightStripProps) {
  const spotlight = useMemo(() => getSpotlightComps(comps), [comps]);

  const cards = [
    {
      key: 'top1',
      label: 'Top 1 nhiều nhất',
      accent: 'border-amber-500/50 bg-amber-950/20 hover:border-amber-400',
      badgeClass: 'bg-amber-500/20 text-amber-300',
      comp: spotlight.top1Comp,
      metricValue: spotlight.top1Comp ? `${spotlight.top1Comp.top1Rate.toFixed(1)}%` : '—',
      metricLabel: 'Top 1',
    },
    {
      key: 'top4',
      label: 'Top 4 ổn định nhất',
      accent: 'border-emerald-500/50 bg-emerald-950/20 hover:border-emerald-400',
      badgeClass: 'bg-emerald-500/20 text-emerald-300',
      comp: spotlight.top4Comp,
      metricValue: spotlight.top4Comp ? `${spotlight.top4Comp.top4Rate.toFixed(1)}%` : '—',
      metricLabel: 'Top 4',
    },
    {
      key: 'reroll',
      label: 'Reroll tốt nhất',
      accent: 'border-sky-500/50 bg-sky-950/20 hover:border-sky-400',
      badgeClass: 'bg-sky-500/20 text-sky-300',
      comp: spotlight.rerollComp,
      metricValue: spotlight.rerollComp ? `${spotlight.rerollComp.top4Rate.toFixed(1)}%` : '—',
      metricLabel: 'Top 4 Reroll',
    },
  ].filter((c): c is typeof c & { comp: Comp } => c.comp !== null);

  if (cards.length === 0) return null;

  return (
    <section
      className="grid grid-cols-1 gap-2.5 sm:grid-cols-3"
      aria-label="3 đội hình nổi bật nhất hiện tại"
    >
      {cards.map((card) => {
        const carryUnit = card.comp.units.find((u) => u.role === 'carry') ?? card.comp.units[0];
        const carryChamp = carryUnit ? championById.get(carryUnit.championId) : undefined;

        return (
          <button
            key={card.key}
            type="button"
            onClick={() => onSelectComp(card.comp)}
            className={`flex items-center justify-between gap-2.5 rounded-xl border p-2.5 text-left transition-colors ${card.accent}`}
          >
            <div className="flex min-w-0 items-center gap-2.5">
              {carryChamp && (
                <UnitAvatar
                  champion={carryChamp}
                  size="sm"
                  role="carry"
                  starLevel={carryUnit?.starLevel}
                />
              )}
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span
                    className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${card.badgeClass}`}
                  >
                    {card.label}
                  </span>
                </div>
                <div className="mt-1 truncate text-xs font-bold text-slate-100">
                  {card.comp.name}
                </div>
                <div className="mt-0.5 flex items-center gap-2 text-[11px] text-slate-400">
                  {carryChamp && <span className="truncate">Carry: {carryChamp.name}</span>}
                  <span className="shrink-0 font-semibold text-slate-300">
                    TB #{card.comp.avgPlacement.toFixed(2)}
                  </span>
                </div>
              </div>
            </div>

            <div className="shrink-0 text-right">
              <div className="text-sm font-black text-slate-100">{card.metricValue}</div>
              <div className="text-[10px] text-slate-400">{card.metricLabel}</div>
            </div>
          </button>
        );
      })}
    </section>
  );
}
