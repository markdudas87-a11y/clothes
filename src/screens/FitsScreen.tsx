import { Bookmark, Shuffle } from 'lucide-react';
import { IconButton, ScreenHeader } from '../components/ScreenHeader';
import { choicesFor, type Locks, type SlotOptions } from '../lib/outfit';
import { SLOTS, type Item, type Outfit, type Slot } from '../lib/schema';
import { SLOT_LABEL, SLOT_PLURAL } from '../lib/slots';
import { SlotRow } from './SlotRow';

/** Tile heights per row; together the centred tiles read as a head-to-toe outfit. */
const ROW_HEIGHT: Record<Slot, number> = { outer: 132, top: 132, bottom: 158, shoes: 92 };

interface Props {
  options: SlotOptions;
  outfit: Outfit;
  locks: Locks;
  photoUrls: Readonly<Record<string, string>>;
  onSelect: (slot: Slot, itemId: string | null) => void;
  onToggleLock: (slot: Slot) => void;
  onShuffle: () => void;
  onSave: () => void;
  onOpenItem: (item: Item) => void;
}

export function FitsScreen({
  options,
  outfit,
  locks,
  photoUrls,
  onSelect,
  onToggleLock,
  onShuffle,
  onSave,
  onOpenItem,
}: Props) {
  const canSave = SLOTS.some((slot) => outfit[slot] !== null);

  return (
    <>
      <ScreenHeader
        eyebrow="Dein Outfit"
        title="Fits"
        actions={
          <>
            <IconButton label="Mischen" onClick={onShuffle}>
              <Shuffle size={22} aria-hidden="true" />
            </IconButton>
            <button
              type="button"
              onClick={onSave}
              disabled={!canSave}
              className="pressable flex h-12 items-center gap-2 rounded-full bg-white px-5 text-[16px] font-bold text-black disabled:opacity-40"
            >
              <Bookmark size={18} strokeWidth={2.5} aria-hidden="true" />
              Speichern
            </button>
          </>
        }
      />
      <p className="-mt-2 mb-5 px-6 text-[15px] text-text-2">
        Wische die Reihen, um Teile zu wechseln. Tippe auf ein Teil für Details.
      </p>
      {SLOTS.map((slot) => {
        const choices = choicesFor(slot, options);
        const index = choices.findIndex((item) => (item?.id ?? null) === outfit[slot]);
        return (
          <SlotRow
            key={slot}
            label={SLOT_LABEL[slot]}
            emptyText={`Keine ${SLOT_PLURAL[slot]} im Schrank`}
            choices={choices}
            selectedIndex={Math.max(0, index)}
            height={ROW_HEIGHT[slot]}
            locked={locks[slot]}
            photoUrls={photoUrls}
            onToggleLock={() => onToggleLock(slot)}
            onSelectIndex={(i) => onSelect(slot, choices[i]?.id ?? null)}
            onOpenItem={onOpenItem}
          />
        );
      })}
    </>
  );
}
