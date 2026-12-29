import { useMemo } from 'react';
import { getMetaFreshness } from '../lib/metaFreshness';
import type { MetaVersion } from '../lib/types';

export type AppTab = 'comps' | 'items';

interface HeaderProps {
  metaVersion: MetaVersion;
  activeTab: AppTab;
  onTabChange: (tab: AppTab) => void;
  selectedBadgeCount: number;
  compactMode: boolean;
  onToggleCompact: () => void;
}

export function Header({
  metaVersion,
  activeTab,
  onTabChange,
  selectedBadgeCount,
  compactMode,
  onToggleCompact,
}: HeaderProps) {
  // Computed once when metaVersion.updatedAt changes — zero background timers/setInterval
  const freshness = useMemo(
    () => getMetaFreshness(metaVersion.updatedAt),
    [metaVersion.updatedAt],
  );

  return (
    <header className="sticky top-0 z-30 border-b border-slate-800 bg-[#0b0f17]">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 px-3 py-2.5 sm:px-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-amber-500/60 bg-amber-500/15 text-xs font-black text-amber-300">
            TFT
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-1.5">
              <h1 className="text-sm font-bold tracking-tight text-slate-100 sm:text-base">
                ĐTCL Lite
              </h1>
              <span
                className="rounded-md border border-amber-500/40 bg-amber-500/10 px-1.5 py-0.5 text-[11px] font-semibold text-amber-300"
                title={`Mùa ${metaVersion.setNumber}: ${metaVersion.setName}`}
              >
                Mùa {metaVersion.setNumber} • Patch {metaVersion.patchVersion}
              </span>
              <span
                className={`rounded-md border px-1.5 py-0.5 text-[10px] font-medium ${
                  freshness.isStale
                    ? 'border-orange-500/70 bg-orange-500/15 text-orange-200'
                    : 'border-slate-700 bg-slate-900 text-slate-400'
                }`}
                title={
                  freshness.isStale
                    ? `Dữ liệu đã quá 48 giờ (${metaVersion.updatedAt}). Kiểm tra lại workflow cập nhật tự động hoặc API key.`
                    : `Cập nhật lúc ${metaVersion.updatedAt}`
                }
              >
                {freshness.isStale ? `⚠ Cũ • ${freshness.label.replace(/^Cập nhật\s+/i, '')}` : freshness.label}
              </span>
            </div>
            {!compactMode && (
              <p className="hidden text-[11px] text-slate-400 sm:block">
                {metaVersion.setName} — Siêu nhẹ cho màn hình phụ &amp; điện thoại
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onToggleCompact}
            aria-pressed={compactMode}
            title="Chế độ thu gọn khi đang đánh: ẩn mô tả dài, giữ sơ đồ 4×7 & đồ chuẩn"
            className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
              compactMode
                ? 'border-emerald-400/70 bg-emerald-500/20 text-emerald-200'
                : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-600 hover:text-white'
            }`}
          >
            {compactMode ? 'Thu gọn: Bật' : 'Thu gọn'}
          </button>

          <nav
            className="flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-900 p-1"
            aria-label="Chức năng chính"
          >
            <button
              type="button"
              onClick={() => onTabChange('comps')}
              className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors sm:px-3 sm:py-1.5 sm:text-sm ${
                activeTab === 'comps'
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              Đội hình ổn
            </button>
            <button
              type="button"
              onClick={() => onTabChange('items')}
              className={`relative rounded-md px-2.5 py-1 text-xs font-semibold transition-colors sm:px-3 sm:py-1.5 sm:text-sm ${
                activeTab === 'items'
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              Đồ phù hợp
              {selectedBadgeCount > 0 && (
                <span
                  className={`ml-1.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-bold ${
                    activeTab === 'items'
                      ? 'bg-slate-950 text-amber-400'
                      : 'bg-amber-500 text-slate-950'
                  }`}
                >
                  {selectedBadgeCount}
                </span>
              )}
            </button>
          </nav>
        </div>
      </div>
    </header>
  );
}
