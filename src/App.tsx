import { useCallback, useMemo, useState } from 'react';
import metaVersionRaw from './data/meta_version.json';
import championsRaw from './data/champions.json';
import traitsRaw from './data/traits.json';
import itemsRaw from './data/items.json';
import compsRaw from './data/comps.json';
import { Header, type AppTab } from './components/Header';
import { CompList } from './components/CompList';
import { ItemsAndEmblemsView } from './components/ItemsAndEmblemsView';
import { CompFinderView } from './components/CompFinderView';
import { CompDetailModal } from './components/CompDetailModal';
import { CompCompareModal } from './components/CompCompareModal';
import { ItemDetailSheet } from './components/ItemDetailSheet';
import { useVersionedStorage } from './hooks/useVersionedStorage';
import { getCraftableItems, type ComponentCounts } from './lib/itemMatcher';
import type {
  BaseComponent,
  Champion,
  Comp,
  CompletedItem,
  ItemsDataset,
  MetaVersion,
  Trait,
} from './lib/types';

const metaVersion = metaVersionRaw as MetaVersion;
const champions = championsRaw as Champion[];
const traits = traitsRaw as Trait[];
const itemsDataset = itemsRaw as ItemsDataset;
const comps = compsRaw as Comp[];

export const VERSION_KEY = `${metaVersion.setNumber}-${metaVersion.patchVersion}`;

export function App() {
  const [activeTab, setActiveTab] = useVersionedStorage<AppTab>(VERSION_KEY, 'tab-v2', 'comps');
  const [compactMode, setCompactMode] = useVersionedStorage<boolean>(
    VERSION_KEY,
    'compact-mode',
    false,
  );
  const [ownedComponents, setOwnedComponents] = useVersionedStorage<ComponentCounts>(
    VERSION_KEY,
    'owned-components',
    {},
  );
  const [ownedChampions, setOwnedChampions] = useVersionedStorage<string[]>(
    VERSION_KEY,
    'owned-champions',
    [],
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);
  const [selectedComp, setSelectedComp] = useState<Comp | null>(null);
  const [selectedItem, setSelectedItem] = useState<CompletedItem | null>(null);

  const championById = useMemo(
    () => new Map<string, Champion>(champions.map((c) => [c.id, c])),
    [],
  );
  const traitById = useMemo(() => new Map<string, Trait>(traits.map((t) => [t.id, t])), []);
  const componentById = useMemo(
    () => new Map<string, BaseComponent>(itemsDataset.components.map((c) => [c.id, c])),
    [],
  );
  const completedById = useMemo(
    () => new Map<string, CompletedItem>(itemsDataset.completed.map((i) => [i.id, i])),
    [],
  );
  const compById = useMemo(() => new Map<string, Comp>(comps.map((c) => [c.id, c])), []);

  const craftableItemIds = useMemo(() => {
    const list = getCraftableItems(itemsDataset.completed, ownedComponents);
    return new Set(list.map((i) => i.id));
  }, [ownedComponents]);

  const selectedBadgeCount = useMemo(
    () =>
      Object.values(ownedComponents).reduce((sum, n) => sum + n, 0) + ownedChampions.length,
    [ownedComponents, ownedChampions],
  );

  const toggleCompare = useCallback((compId: string) => {
    setCompareIds((prev) => {
      if (prev.includes(compId)) return prev.filter((id) => id !== compId);
      if (prev.length >= 2) return prev;
      return [...prev, compId];
    });
  }, []);

  const comparedPair = useMemo<[Comp, Comp] | null>(() => {
    if (compareIds.length !== 2) return null;
    const a = compById.get(compareIds[0]);
    const b = compById.get(compareIds[1]);
    return a && b ? [a, b] : null;
  }, [compareIds, compById]);

  return (
    <div className="min-h-screen bg-[#0b0f17] text-slate-100">
      <Header
        metaVersion={metaVersion}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        selectedBadgeCount={selectedBadgeCount}
        compactMode={compactMode}
        onToggleCompact={() => setCompactMode((prev) => !prev)}
      />

      <main className="mx-auto max-w-6xl px-3 py-3.5 sm:px-4">
        {activeTab === 'comps' && (
          <CompList
            versionKey={VERSION_KEY}
            searchQuery={searchQuery}
            comps={comps}
            traits={traits}
            completedItems={itemsDataset.completed}
            craftableItemIds={craftableItemIds}
            championById={championById}
            traitById={traitById}
            completedById={completedById}
            compactMode={compactMode}
            compareIds={compareIds}
            onToggleCompare={toggleCompare}
            onOpenCompare={() => setCompareOpen(true)}
            onClearCompare={() => {
              setCompareIds([]);
              setCompareOpen(false);
            }}
            onSelectComp={setSelectedComp}
            onSelectItem={setSelectedItem}
          />
        )}

        {activeTab === 'items' && (
          <ItemsAndEmblemsView
            searchQuery={searchQuery}
            components={itemsDataset.components}
            completedItems={itemsDataset.completed}
            emblems={itemsDataset.emblems ?? []}
            comps={comps}
            componentById={componentById}
            championById={championById}
            traitById={traitById}
            compactMode={compactMode}
            onSelectItem={setSelectedItem}
            onSelectComp={setSelectedComp}
          />
        )}

        {activeTab === 'finder' && (
          <CompFinderView
            searchQuery={searchQuery}
            components={itemsDataset.components}
            completedItems={itemsDataset.completed}
            champions={champions}
            comps={comps}
            championById={championById}
            completedById={completedById}
            ownedComponents={ownedComponents}
            onOwnedChange={setOwnedComponents}
            ownedChampions={ownedChampions}
            onOwnedChampionsChange={setOwnedChampions}
            compactMode={compactMode}
            onSelectItem={setSelectedItem}
            onSelectComp={setSelectedComp}
          />
        )}
      </main>

      <footer className="mx-auto max-w-6xl border-t border-slate-900 px-3 py-4 text-center text-[11px] text-slate-500 sm:px-4">
        ĐTCL Lite • Dữ liệu tĩnh ngoại tuyến (Mùa {metaVersion.setNumber} • Patch{' '}
        {metaVersion.patchVersion}) • Không polling, không tốn RAM khi đang mở game.
      </footer>

      {selectedComp && (
        <CompDetailModal
          comp={selectedComp}
          championById={championById}
          traitById={traitById}
          completedById={completedById}
          compactMode={compactMode}
          onToggleCompact={() => setCompactMode((prev) => !prev)}
          onClose={() => setSelectedComp(null)}
          onSelectItem={setSelectedItem}
        />
      )}

      {compareOpen && comparedPair && (
        <CompCompareModal
          compA={comparedPair[0]}
          compB={comparedPair[1]}
          championById={championById}
          traitById={traitById}
          completedById={completedById}
          compactMode={compactMode}
          onClose={() => setCompareOpen(false)}
          onSelectItem={setSelectedItem}
        />
      )}

      {selectedItem && (
        <ItemDetailSheet
          item={selectedItem}
          comps={comps}
          componentById={componentById}
          championById={championById}
          onClose={() => setSelectedItem(null)}
          onSelectComp={(comp) => {
            setSelectedItem(null);
            setSelectedComp(comp);
          }}
        />
      )}
    </div>
  );
}

export default App;
