import { useEffect, useMemo, useRef } from 'react';
import { getMetaFreshness } from '../lib/metaFreshness';
import type { MetaVersion } from '../lib/types';

export type AppTab = 'comps' | 'items' | 'finder';

interface HeaderProps {
  metaVersion: MetaVersion;
  activeTab: AppTab;
  onTabChange: (tab: AppTab) => void;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  selectedBadgeCount: number;
  compactMode: boolean;
  onToggleCompact: () => void;
}

export function Header({
  metaVersion,
  activeTab,
  onTabChange,
  searchQuery,
  onSearchChange,
  selectedBadgeCount,
  compactMode,
  onToggleCompact,
}: HeaderProps) {
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Computed once when metaVersion.updatedAt changes — zero background timers/setInterval
  const freshness = useMemo(
    () => getMetaFreshness(metaVersion.updatedAt),
    [metaVersion.updatedAt],
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
        searchInputRef.current?.select();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <header className="sticky top-0 z-30 border-b border-slate-800 bg-[#0b0f17]">
      <div className="mx-auto max-w-6xl px-3 py-2 sm:px-4">
        {/* Top row: Brand + Version/Freshness + Unified Search (desktop) + Compact toggle */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-amber-500/60 bg-amber-500/15 text-[11px] font-black text-amber-300">
              TFT
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <h1 className="text-sm font-bold tracking-tight text-slate-100">ĐTCL Lite</h1>
              <span
                className="rounded-md border border-amber-500/40 bg-amber-500/10 px-1.5 py-0.5 text-[11px] font-semibold text-amber-300"
                title={`Mùa ${metaVersion.setNumber}: ${metaVersion.setName}`}
              >
                Mùa {metaVersion.setNumber} • Patch {metaVersion.patchVersion}
              </span>
              <span
                className={`rounded-md border px-1.5 py-0.5 text-[10px] font-medium ${
                  freshness.isStale
                    ? 'border-amber-500/80 bg-orange-500/20 text-amber-200'
                    : 'border-slate-700 bg-slate-900 text-slate-400'
                }`}
                title={
                  freshness.isStale
                    ? `Dữ liệu đã quá 48 giờ (${metaVersion.updatedAt}). Kiểm tra lại workflow cập nhật tự động hoặc API key.`
                    : `Cập nhật lúc ${metaVersion.updatedAt}`
                }
              >
                {freshness.isStale
                  ? `⚠ Cũ • ${freshness.label.replace(/^Cập nhật\s+/i, '')}`
                  : freshness.label}
              </span>
            </div>
          </div>

          <div className="flex flex-1 items-center justify-end gap-2 sm:flex-initial">
            {/* Unified Search Input (Ctrl + K) */}
            <div className="relative hidden w-64 md:block lg:w-80">
              <input
                ref={searchInputRef}
                type="search"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    if (searchQuery) onSearchChange('');
                    searchInputRef.current?.blur();
                  }
                }}
                placeholder="Tìm đội hình, tướng, tộc/hệ, đồ..."
                className="w-full rounded-lg border border-slate-700 bg-slate-950 py-1.5 pl-3 pr-14 text-xs text-slate-100 placeholder-slate-500 focus:border-amber-400 focus:outline-none"
                aria-label="Tìm kiếm gộp đội hình, tướng, tộc hệ, trang bị"
              />
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded px-1.5 py-0.5 text-[10px] font-semibold text-slate-400 hover:bg-slate-800 hover:text-slate-200"
                  aria-label="Xóa từ khóa tìm kiếm"
                >
                  ✕
                </button>
              ) : (
                <kbd className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 font-mono text-[10px] text-slate-400">
                  Ctrl K
                </kbd>
              )}
            </div>

            <button
              type="button"
              onClick={onToggleCompact}
              aria-pressed={compactMode}
              title="Chế độ thu gọn khi đang đánh: ẩn mô tả dài, giữ sơ đồ 4×7 & đồ chuẩn"
              className={`shrink-0 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                compactMode
                  ? 'border-emerald-400/70 bg-emerald-500/20 text-emerald-200'
                  : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-600 hover:text-white'
              }`}
            >
              {compactMode ? 'Thu gọn: Bật' : 'Thu gọn'}
            </button>
          </div>
        </div>

        {/* Second row: Mobile unified search + 3 ultra-compact navigation tabs */}
        <div className="mt-2 flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
          {/* Mobile search bar */}
          <div className="relative md:hidden">
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Tìm đội hình, tướng, tộc/hệ, trang bị..."
              className="w-full rounded-lg border border-slate-700 bg-slate-950 py-1.5 pl-3 pr-8 text-xs text-slate-100 placeholder-slate-500 focus:border-amber-400 focus:outline-none"
              aria-label="Tìm kiếm gộp trên điện thoại"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded px-1 py-0.5 text-[10px] text-slate-400"
                aria-label="Xóa tìm kiếm"
              >
                ✕
              </button>
            )}
          </div>

          <nav
            className="grid grid-cols-3 gap-1 rounded-lg border border-slate-800 bg-slate-900 p-1 md:inline-flex"
            aria-label="Điều hướng chính"
          >
            <button
              type="button"
              onClick={() => onTabChange('comps')}
              className={`rounded-md px-2 py-1.5 text-center text-xs font-semibold transition-colors sm:px-3.5 ${
                activeTab === 'comps'
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              Đội Hình
            </button>
            <button
              type="button"
              onClick={() => onTabChange('items')}
              className={`rounded-md px-2 py-1.5 text-center text-xs font-semibold transition-colors sm:px-3.5 ${
                activeTab === 'items'
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              Đồ &amp; Ghép Ấn
            </button>
            <button
              type="button"
              onClick={() => onTabChange('finder')}
              className={`inline-flex items-center justify-center gap-1 rounded-md px-2 py-1.5 text-center text-xs font-semibold transition-colors sm:px-3.5 ${
                activeTab === 'finder'
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <span className="truncate">Tìm Bài Theo Đồ/Tướng</span>
              {selectedBadgeCount > 0 && (
                <span
                  className={`inline-flex h-4 min-w-4 shrink-0 items-center justify-center rounded-full px-1 text-[10px] font-bold ${
                    activeTab === 'finder'
                      ? 'bg-slate-950 text-amber-400'
                      : 'bg-amber-500 text-slate-950'
                  }`}
                >
                  {selectedBadgeCount}
                </span>
              )}
            </button>
          </nav>

          {!compactMode && (
            <p className="hidden text-[11px] text-slate-500 md:block">
              {metaVersion.setName} • Mẹo: nhấn <span className="font-mono text-slate-400">Ctrl+K</span> để lọc nhanh mọi tab
            </p>
          )}
        </div>
      </div>
    </header>
  );
}
