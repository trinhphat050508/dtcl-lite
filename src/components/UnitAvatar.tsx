import { useState } from 'react';
import type { Champion, ChampionCost, UnitRole } from '../lib/types';

const COST_BORDER: Record<ChampionCost, string> = {
  1: 'border-slate-400/70 bg-slate-800 text-slate-200',
  2: 'border-emerald-500/80 bg-emerald-950/70 text-emerald-200',
  3: 'border-sky-500/80 bg-sky-950/70 text-sky-200',
  4: 'border-fuchsia-500/85 bg-fuchsia-950/70 text-fuchsia-200',
  5: 'border-amber-400/90 bg-amber-950/70 text-amber-200',
  7: 'border-yellow-300 bg-amber-900/70 text-yellow-100',
};

const COST_DOT: Record<ChampionCost, string> = {
  1: 'bg-slate-400',
  2: 'bg-emerald-400',
  3: 'bg-sky-400',
  4: 'bg-fuchsia-400',
  5: 'bg-amber-400',
  7: 'bg-yellow-300',
};

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

interface UnitAvatarProps {
  champion: Champion;
  size?: 'sm' | 'md' | 'lg';
  role?: UnitRole;
  starLevel?: 2 | 3;
  showName?: boolean;
}

export function UnitAvatar({
  champion,
  size = 'md',
  role,
  starLevel,
  showName = false,
}: UnitAvatarProps) {
  const [imgFailed, setImgFailed] = useState(false);

  const boxSize =
    size === 'sm'
      ? 'h-9 w-9 text-[11px]'
      : size === 'lg'
        ? 'h-12 w-12 text-sm'
        : 'h-10 w-10 text-xs';

  const roleRing =
    role === 'carry'
      ? 'ring-2 ring-amber-400/90'
      : role === 'tank'
        ? 'ring-2 ring-cyan-400/80'
        : '';

  return (
    <div className="inline-flex flex-col items-center gap-0.5 select-none">
      <div className="relative">
        <div
          className={`relative flex items-center justify-center overflow-hidden rounded-lg border-2 font-bold tracking-tight ${boxSize} ${COST_BORDER[champion.cost]} ${roleRing}`}
          title={`${champion.name} (${champion.cost} vàng)`}
        >
          {champion.icon && !imgFailed ? (
            <img
              src={champion.icon}
              alt={champion.name}
              loading="lazy"
              decoding="async"
              onError={() => setImgFailed(true)}
              className="h-full w-full object-cover"
            />
          ) : (
            <span>{getInitials(champion.name)}</span>
          )}
          <span
            className={`absolute bottom-0.5 right-0.5 h-1.5 w-1.5 rounded-full ${COST_DOT[champion.cost]}`}
            aria-hidden="true"
          />
        </div>

        {starLevel === 3 && (
          <span
            className="absolute -top-2 left-1/2 -translate-x-1/2 whitespace-nowrap rounded bg-amber-400 px-1 text-[8px] font-black leading-tight text-slate-950"
            title="Cần roll 3 sao"
          >
            ★★★
          </span>
        )}
        {role === 'carry' && (
          <span
            className="absolute -bottom-1 -left-1 rounded bg-amber-500 px-1 text-[8px] font-extrabold uppercase leading-tight text-slate-950"
            title="Carry chính"
          >
            C
          </span>
        )}
        {role === 'tank' && (
          <span
            className="absolute -bottom-1 -left-1 rounded bg-cyan-400 px-1 text-[8px] font-extrabold uppercase leading-tight text-slate-950"
            title="Tank chính"
          >
            T
          </span>
        )}
      </div>
      {champion.isUnlockable && (
        <span
          className="rounded border border-fuchsia-400/60 bg-fuchsia-500/20 px-1 text-[8px] font-bold leading-tight text-fuchsia-200"
          title="Tướng cần mở khóa trong trận"
        >
          Cần mở khóa
        </span>
      )}
      {showName && (
        <span className="max-w-[54px] truncate text-[10px] font-medium text-slate-300">
          {champion.name}
        </span>
      )}
    </div>
  );
}
