import { useState } from 'react';
import type { BaseComponent, CompletedItem } from '../lib/types';

function getComponentColor(id: string): string {
  if (id.includes('BFSword')) return 'border-orange-500/70 bg-orange-950/60 text-orange-200';
  if (id.includes('RecurveBow')) return 'border-amber-500/70 bg-amber-950/60 text-amber-200';
  if (id.includes('NeedlesslyLargeRod')) return 'border-violet-500/70 bg-violet-950/60 text-violet-200';
  if (id.includes('TearOfTheGoddess')) return 'border-sky-500/70 bg-sky-950/60 text-sky-200';
  if (id.includes('ChainVest')) return 'border-slate-400/70 bg-slate-800 text-slate-200';
  if (id.includes('NegatronCloak')) return 'border-teal-500/70 bg-teal-950/60 text-teal-200';
  if (id.includes('GiantsBelt')) return 'border-rose-500/70 bg-rose-950/60 text-rose-200';
  if (id.includes('SparringGloves')) return 'border-lime-500/70 bg-lime-950/60 text-lime-200';
  return 'border-slate-500 bg-slate-800 text-slate-200';
}

function shortCode(name: string): string {
  const words = name.trim().split(/\s+/);
  if (words.length >= 2) {
    return (words[0][0] + words[1][0]).toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

interface ComponentIconProps {
  component: BaseComponent;
  size?: 'xs' | 'sm' | 'md';
}

export function ComponentIcon({ component, size = 'sm' }: ComponentIconProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const style = getComponentColor(component.id);
  const dim =
    size === 'xs'
      ? 'h-5 w-5 text-[9px]'
      : size === 'md'
        ? 'h-8 w-8 text-xs'
        : 'h-6 w-6 text-[10px]';

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center overflow-hidden rounded border font-bold ${dim} ${style}`}
      title={`${component.name} (${component.stat})`}
    >
      {component.icon && !imgFailed ? (
        <img
          src={component.icon}
          alt={component.name}
          loading="lazy"
          decoding="async"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        component.shortName.slice(0, 2).toUpperCase()
      )}
    </span>
  );
}

interface CompletedItemChipProps {
  item: CompletedItem;
  onClick?: () => void;
  compact?: boolean;
  highlight?: boolean;
}

export function CompletedItemChip({
  item,
  onClick,
  compact = false,
  highlight = false,
}: CompletedItemChipProps) {
  const [imgFailed, setImgFailed] = useState(false);

  const baseClass = `inline-flex items-center gap-1.5 rounded-md border text-left transition-colors ${
    compact ? 'px-1.5 py-0.5 text-[11px]' : 'px-2 py-1 text-xs'
  } ${
    highlight
      ? 'border-amber-400/70 bg-amber-500/15 text-amber-100 hover:bg-amber-500/25'
      : 'border-slate-700 bg-slate-800/90 text-slate-200 hover:border-slate-500 hover:bg-slate-800'
  }`;

  const content = (
    <>
      <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center overflow-hidden rounded bg-slate-900 text-[9px] font-bold text-amber-300">
        {item.icon && !imgFailed ? (
          <img
            src={item.icon}
            alt={item.name}
            loading="lazy"
            decoding="async"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover"
          />
        ) : (
          shortCode(item.name)
        )}
      </span>
      <span className="truncate font-medium">{item.name}</span>
    </>
  );

  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={baseClass}>
        {content}
      </button>
    );
  }

  return <span className={baseClass}>{content}</span>;
}

interface MiniItemIconProps {
  item: CompletedItem;
  onClick?: () => void;
}

export function MiniItemIcon({ item, onClick }: MiniItemIconProps) {
  const [imgFailed, setImgFailed] = useState(false);

  const inner = (
    <span
      className="inline-flex h-[18px] w-[18px] shrink-0 items-center justify-center overflow-hidden rounded border border-amber-400/50 bg-slate-900 text-[8px] font-bold text-amber-200 hover:border-amber-300"
      title={item.name}
    >
      {item.icon && !imgFailed ? (
        <img
          src={item.icon}
          alt={item.name}
          loading="lazy"
          decoding="async"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        shortCode(item.name)
      )}
    </span>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className="inline-flex rounded focus:outline-none focus:ring-1 focus:ring-amber-400"
        aria-label={`Xem trang bị ${item.name}`}
      >
        {inner}
      </button>
    );
  }

  return inner;
}
