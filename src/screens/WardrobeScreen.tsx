import { useMemo, useState } from 'react';
import { Database } from 'lucide-react';
import { ItemVisual } from '../components/ItemVisual';
import { IconButton, ScreenHeader } from '../components/ScreenHeader';
import { metaLine } from '../lib/items';
import { SLOTS, type Item, type Slot } from '../lib/schema';
import { SLOT_PLURAL, slotOf, whyNotWearable } from '../lib/slots';
import { cn, compareText } from '../lib/text';

type Filter = 'all' | Slot;

interface Props {
  items: readonly Item[];
  photoUrls: Readonly<Record<string, string>>;
  onOpenItem: (item: Item) => void;
  onOpenData: () => void;
}

export function WardrobeScreen({ items, photoUrls, onOpenItem, onOpenData }: Props) {
  const [filter, setFilter] = useState<Filter>('all');

  const groups = useMemo(() => {
    const bySlot: Record<Slot, Item[]> = { outer: [], top: [], bottom: [], shoes: [] };
    for (const item of items) bySlot[slotOf(item)].push(item);
    for (const slot of SLOTS) {
      bySlot[slot].sort(
        (a, b) =>
          compareText(a.category, b.category) ||
          compareText(a.name, b.name) ||
          compareText(a.color, b.color),
      );
    }
    return bySlot;
  }, [items]);

  const visible = SLOTS.filter(
    (slot) => (filter === 'all' || filter === slot) && groups[slot].length,
  );

  return (
    <>
      <ScreenHeader
        eyebrow={`${items.length} Teile`}
        title="Schrank"
        actions={
          <IconButton label="Daten: Import und Backup" onClick={onOpenData}>
            <Database size={21} aria-hidden="true" />
          </IconButton>
        }
      />

      <div
        className="no-scrollbar mb-6 flex gap-2 overflow-x-auto px-6"
        role="group"
        aria-label="Filter"
      >
        {(['all', ...SLOTS] as const).map((option) => {
          const count = option === 'all' ? items.length : groups[option].length;
          const active = option === filter;
          return (
            <button
              key={option}
              type="button"
              onClick={() => setFilter(option)}
              aria-pressed={active}
              className={cn(
                'pressable min-h-11 shrink-0 rounded-full px-4 text-[15px] font-semibold',
                active ? 'bg-white text-black' : 'bg-surface text-text',
              )}
            >
              {option === 'all' ? 'Alle' : SLOT_PLURAL[option]}
              <span className={cn('ml-1.5', active ? 'text-black/50' : 'text-text-3')}>
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {items.length === 0 && (
        <p className="px-6 text-[17px] text-text-2">
          Dein Schrank ist leer. Importiere dein Sheet über den Daten-Knopf oben rechts.
        </p>
      )}

      {visible.map((slot) => (
        <section key={slot} className="mb-8 px-6" aria-labelledby={`section-${slot}`}>
          <h2 id={`section-${slot}`} className="mb-4 text-[26px] font-bold tracking-[-0.01em]">
            {SLOT_PLURAL[slot]}
          </h2>
          <ul className="grid grid-cols-2 gap-x-4 gap-y-5">
            {groups[slot].map((item) => (
              <li key={item.id} className="min-w-0">
                <ItemTile
                  item={item}
                  photoUrl={photoUrls[item.id]}
                  onOpen={() => onOpenItem(item)}
                />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}

function ItemTile({
  item,
  photoUrl,
  onOpen,
}: {
  item: Item;
  photoUrl?: string;
  onOpen: () => void;
}) {
  const notWearable = whyNotWearable(item);
  return (
    <button type="button" onClick={onOpen} className="pressable block w-full min-w-0 text-left">
      <div className="relative">
        <ItemVisual item={item} photoUrl={photoUrl} className="aspect-square w-full rounded-lg" />
        {notWearable && (
          <span className="glass absolute top-2.5 left-2.5 flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-semibold">
            <span className="size-1.5 rounded-full bg-warn" aria-hidden="true" />
            {notWearable.badge}
          </span>
        )}
      </div>
      <p className="mt-2.5 truncate text-[17px] font-semibold">{item.name}</p>
      <p className="truncate text-[15px] text-text-2">{metaLine(item)}</p>
    </button>
  );
}
