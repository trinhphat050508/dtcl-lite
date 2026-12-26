import { useMemo } from 'react';
import type { Champion, CompUnit } from '../lib/types';
import { UnitAvatar } from './UnitAvatar';

interface HexBoardProps {
  units: readonly CompUnit[];
  championById: ReadonlyMap<string, Champion>;
}

const ROWS = [0, 1, 2, 3] as const;
const COLS = [0, 1, 2, 3, 4, 5, 6] as const;

export function HexBoard({ units, championById }: HexBoardProps) {
  const unitAt = useMemo(() => {
    const map = new Map<string, CompUnit>();
    for (const unit of units) {
      const [row, col] = unit.pos;
      map.set(`${row}-${col}`, unit);
    }
    return map;
  }, [units]);

  return (
    <div className="rounded-xl border border-slate-800 bg-[#0d1422] p-2.5 sm:p-3">
      <div className="mb-2 flex items-center justify-between text-[11px] text-slate-400">
        <span>Sơ đồ xếp bài (4×7) — Hàng trên là tuyến đầu</span>
        <div className="flex items-center gap-2.5">
          <span className="inline-flex items-center gap-1">
            <span className="inline-block h-2 w-2 rounded-full bg-amber-400" />
            Carry
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="inline-block h-2 w-2 rounded-full bg-cyan-400" />
            Tank
          </span>
        </div>
      </div>

      <div className="flex flex-col gap-1.5 overflow-x-auto pb-1">
        {ROWS.map((row) => (
          <div
            key={row}
            className={`grid min-w-[300px] grid-cols-7 gap-1 sm:gap-1.5 ${
              row % 2 === 1 ? 'tft-board-row-odd' : ''
            }`}
          >
            {COLS.map((col) => {
              const placed = unitAt.get(`${row}-${col}`);
              const champ = placed ? championById.get(placed.championId) : undefined;

              return (
                <div
                  key={col}
                  className={`flex min-h-[54px] flex-col items-center justify-center rounded-lg border px-0.5 py-1 sm:min-h-[62px] ${
                    champ
                      ? 'border-slate-700 bg-slate-900/90'
                      : 'border-slate-800/80 bg-slate-950/60'
                  }`}
                >
                  {champ && placed ? (
                    <>
                      <UnitAvatar
                        champion={champ}
                        size="sm"
                        role={placed.role}
                        starLevel={placed.starLevel}
                      />
                      <span className="mt-0.5 max-w-full truncate px-0.5 text-[9px] font-medium text-slate-300 sm:text-[10px]">
                        {champ.name}
                      </span>
                    </>
                  ) : (
                    <span className="text-[9px] text-slate-700" aria-hidden="true">
                      •
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
