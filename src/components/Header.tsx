import type { MetaVersion } from '../lib/types';

export type AppTab = 'comps' | 'items';

interface HeaderProps {
  metaVersion: MetaVersion;
  activeTab: AppTab;
  onTabChange: (tab: AppTab) => void;
  selectedComponentCount: number;
}

export function Header({
  metaVersion,
  activeTab,
  onTabChange,
  selectedComponentCount,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-800 bg-[#0b0f17]">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 px-3 py-2.5 sm:px-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-amber-500/60 bg-amber-500/15 text-xs font-black text-amber-300">
            TFT
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-sm font-bold tracking-tight text-slate-100 sm:text-base">
                ĐTCL Lite
              </h1>
              <span
                className="rounded-md border border-amber-500/40 bg-amber-500/10 px-1.5 py-0.5 text-[11px] font-semibold text-amber-300"
                title={`Mùa ${metaVersion.setNumber}: ${metaVersion.setName} — Cập nhật ${metaVersion.updatedAt}`}
              >
                Mùa {metaVersion.setNumber} • Patch {metaVersion.patchVersion}
              </span>
            </div>
            <p className="hidden text-[11px] text-slate-400 sm:block">
              {metaVersion.setName} — Siêu nhẹ cho màn hình phụ &amp; điện thoại
            </p>
          </div>
        </div>

        <nav className="flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-900 p-1" aria-label="Chức năng chính">
          <button
            type="button"
            onClick={() => onTabChange('comps')}
            className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors sm:text-sm ${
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
            className={`relative rounded-md px-3 py-1.5 text-xs font-semibold transition-colors sm:text-sm ${
              activeTab === 'items'
                ? 'bg-amber-500 text-slate-950'
                : 'text-slate-300 hover:bg-slate-800 hover:text-white'
            }`}
          >
            Đồ phù hợp
            {selectedComponentCount > 0 && (
              <span
                className={`ml-1.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-bold ${
                  activeTab === 'items'
                    ? 'bg-slate-950 text-amber-400'
                    : 'bg-amber-500 text-slate-950'
                }`}
              >
                {selectedComponentCount}
              </span>
            )}
          </button>
        </nav>
      </div>
    </header>
  );
}
