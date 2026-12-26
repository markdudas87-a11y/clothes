import { useEffect, useMemo, useState } from 'react';
import { TabBar, type Tab } from './components/TabBar';
import { Toast } from './components/Toast';
import { useToast } from './hooks/useToast';
import { useWardrobe } from './hooks/useWardrobe';
import { newId } from './lib/id';
import {
  buildOptions,
  NO_LOCKS,
  resolveOutfit,
  sameOutfit,
  shuffleOutfit,
  type Locks,
} from './lib/outfit';
import {
  SLOTS,
  type Item,
  type ItemData,
  type Outfit,
  type SavedFit,
  type Slot,
} from './lib/schema';
import { slotOf } from './lib/slots';
import { loadOutfit, saveOutfit } from './lib/storage';
import { AddItemSheet } from './screens/AddItemSheet';
import { DataSheet } from './screens/DataSheet';
import { FitsScreen } from './screens/FitsScreen';
import { ItemSheet } from './screens/ItemSheet';
import { SavedScreen } from './screens/SavedScreen';
import { SaveFitSheet } from './screens/SaveFitSheet';
import { WardrobeScreen } from './screens/WardrobeScreen';

export default function App() {
  const wardrobe = useWardrobe();
  const { catalog, added, fits, setFits, photoUrls } = wardrobe;
  const allItems = useMemo(() => [...catalog.items, ...added], [catalog.items, added]);
  const addedIds = useMemo(() => new Set(added.map((item) => item.id)), [added]);
  const { toast, show: showToast, dismiss: dismissToast } = useToast();

  const [tab, setTab] = useState<Tab>('saved');
  const [openItemId, setOpenItemId] = useState<string | null>(null);
  const [dataOpen, setDataOpen] = useState(false);
  const [saveOpen, setSaveOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);

  const options = useMemo(() => buildOptions(allItems), [allItems]);
  const itemsById = useMemo(() => new Map(allItems.map((item) => [item.id, item])), [allItems]);

  // The draft may point at items that are gone or no longer wearable; the resolved outfit never does.
  const [draft, setDraft] = useState<Outfit>(loadOutfit);
  const outfit = useMemo(() => resolveOutfit(draft, options), [draft, options]);
  const [locks, setLocks] = useState<Locks>(NO_LOCKS);

  useEffect(() => {
    saveOutfit(outfit);
  }, [outfit]);

  const openItem = openItemId ? (itemsById.get(openItemId) ?? null) : null;
  const outfitNames = SLOTS.flatMap((slot) => {
    const id = outfit[slot];
    const item = id ? itemsById.get(id) : undefined;
    return item ? [item.name] : [];
  }).join(' • ');

  const goTo = (next: Tab) => {
    setTab(next);
    window.scrollTo({ top: 0 });
  };

  const selectSlot = (slot: Slot, itemId: string | null) => setDraft({ ...outfit, [slot]: itemId });

  const startSave = () => {
    const existing = fits.find((fit) => sameOutfit(fit.outfit, outfit));
    if (existing) showToast(`Schon gespeichert als «${existing.name}»`);
    else setSaveOpen(true);
  };

  const saveFit = (name: string) => {
    const fit: SavedFit = { id: newId(), name, outfit, createdAt: new Date().toISOString() };
    setFits((previous) => [fit, ...previous]);
    setSaveOpen(false);
    showToast('Fit gespeichert', { label: 'Ansehen', run: () => goTo('saved') });
  };

  const wearFit = (fit: SavedFit) => {
    const resolved = resolveOutfit(fit.outfit, options);
    const replaced = SLOTS.filter((slot) => resolved[slot] !== fit.outfit[slot]).length;
    setDraft(fit.outfit);
    goTo('fits');
    if (replaced === 1) showToast('Ein Teil ist nicht mehr im Schrank und wurde ersetzt');
    else if (replaced > 1)
      showToast(`${replaced} Teile sind nicht mehr im Schrank und wurden ersetzt`);
  };

  const deleteFit = (fit: SavedFit) => {
    setFits((previous) => previous.filter((candidate) => candidate.id !== fit.id));
    showToast(`«${fit.name}» gelöscht`, {
      label: 'Rückgängig',
      run: () =>
        setFits((previous) =>
          previous.some((candidate) => candidate.id === fit.id)
            ? previous
            : [...previous, fit].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
        ),
    });
  };

  const tryOn = (item: Item) => {
    setDraft({ ...outfit, [slotOf(item)]: item.id });
    setOpenItemId(null);
    goTo('fits');
  };

  const openDetails = (item: Item) => setOpenItemId(item.id);

  const addItem = async (data: ItemData, photo: File | null) => {
    const item = await wardrobe.addItem(data, photo);
    showToast(`«${item.name}» hinzugefügt`, { label: 'Ansehen', run: () => openDetails(item) });
    return item;
  };

  const deleteItem = (item: Item) => {
    setOpenItemId(null);
    void wardrobe
      .deleteItem(item)
      .then((undo) =>
        showToast(`«${item.name}» gelöscht`, { label: 'Rückgängig', run: () => void undo() }),
      );
  };

  return (
    <>
      <main className="mx-auto min-h-dvh max-w-[480px] pb-[calc(env(safe-area-inset-bottom)+120px)]">
        {tab === 'fits' && (
          <FitsScreen
            options={options}
            outfit={outfit}
            locks={locks}
            photoUrls={photoUrls}
            onSelect={selectSlot}
            onToggleLock={(slot) =>
              setLocks((previous) => ({ ...previous, [slot]: !previous[slot] }))
            }
            onShuffle={() => setDraft(shuffleOutfit(outfit, options, locks))}
            onSave={startSave}
            onOpenItem={openDetails}
          />
        )}
        {tab === 'wardrobe' && (
          <WardrobeScreen
            items={allItems}
            photoUrls={photoUrls}
            onOpenItem={openDetails}
            onAdd={() => setAddOpen(true)}
            onOpenData={() => setDataOpen(true)}
          />
        )}
        {tab === 'saved' && (
          <SavedScreen
            fits={fits}
            itemsById={itemsById}
            onWear={wearFit}
            onDelete={deleteFit}
            onGoToFits={() => goTo('fits')}
          />
        )}
      </main>

      <TabBar active={tab} onChange={goTo} />
      <Toast toast={toast} onDismiss={dismissToast} />

      <ItemSheet
        item={openItem}
        photoUrl={openItem ? photoUrls[openItem.id] : undefined}
        onClose={() => setOpenItemId(null)}
        onSetPhoto={(item, file) => wardrobe.setPhoto(item.id, file)}
        onRemovePhoto={(item) => wardrobe.removePhoto(item.id)}
        onTryOn={tryOn}
        onDelete={openItem && addedIds.has(openItem.id) ? deleteItem : undefined}
      />
      <AddItemSheet open={addOpen} onAdd={addItem} onClose={() => setAddOpen(false)} />
      <SaveFitSheet
        open={saveOpen}
        defaultName={`Fit ${fits.length + 1}`}
        summary={outfitNames}
        onSave={saveFit}
        onClose={() => setSaveOpen(false)}
      />
      <DataSheet
        open={dataOpen}
        catalog={catalog}
        onClose={() => setDataOpen(false)}
        onImportCsv={wardrobe.importCsv}
        onExportBackup={wardrobe.exportBackup}
        onReadBackup={wardrobe.readBackup}
        onRestoreBackup={wardrobe.restoreBackup}
      />
    </>
  );
}
