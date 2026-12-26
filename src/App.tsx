import { useMemo, useState } from 'react';
import metaVersionRaw from './data/meta_version.json';
import championsRaw from './data/champions.json';
import traitsRaw from './data/traits.json';
import itemsRaw from './data/items.json';
import compsRaw from './data/comps.json';
import { Header, type AppTab } from './components/Header';
import { CompList } from './components/CompList';
import { ItemBuilder } from './components/ItemBuilder';
import { CompDetailModal } from './components/CompDetailModal';
import { ItemDetailSheet } from './components/ItemDetailSheet';
import { useVersionedStorage } from './hooks/useVersionedStorage';
import type { ComponentCounts } from './lib/itemMatcher';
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
  const [activeTab, setActiveTab] = useVersionedStorage<AppTab>(VERSION_KEY, 'tab', 'comps');
  const [ownedComponents, setOwnedComponents] = useVersionedStorage<ComponentCounts>(
    VERSION_KEY,
    'owned-components',
    {},
  );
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

  const selectedComponentCount = useMemo(
    () => Object.values(ownedComponents).reduce((sum, n) => sum + n, 0),
    [ownedComponents],
  );

  return (
    <div className="min-h-screen bg-[#0b0f17] text-slate-100">
      <Header
        metaVersion={metaVersion}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        selectedComponentCount={selectedComponentCount}
      />

      <main className="mx-auto max-w-5xl px-3 py-4 sm:px-4">
        {activeTab === 'comps' ? (
          <CompList
            versionKey={VERSION_KEY}
            comps={comps}
            traits={traits}
            championById={championById}
            traitById={traitById}
            completedById={completedById}
            onSelectComp={setSelectedComp}
            onSelectItem={setSelectedItem}
          />
        ) : (
          <ItemBuilder
            components={itemsDataset.components}
            completedItems={itemsDataset.completed}
            comps={comps}
            componentById={componentById}
            championById={championById}
            completedById={completedById}
            ownedComponents={ownedComponents}
            onOwnedChange={setOwnedComponents}
            onSelectItem={setSelectedItem}
            onSelectComp={setSelectedComp}
          />
        )}
      </main>

      <footer className="mx-auto max-w-5xl border-t border-slate-900 px-3 py-4 text-center text-[11px] text-slate-500 sm:px-4">
        ĐTCL Lite • Dữ liệu tĩnh ngoại tuyến (Mùa {metaVersion.setNumber} • Patch{' '}
        {metaVersion.patchVersion}) • Không polling, không tốn RAM khi đang mở game.
      </footer>

      {selectedComp && (
        <CompDetailModal
          comp={selectedComp}
          championById={championById}
          traitById={traitById}
          completedById={completedById}
          onClose={() => setSelectedComp(null)}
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
