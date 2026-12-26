import { Bookmark, Shuffle } from 'lucide-react';
import { FullFit } from '../components/FullFit';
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
        title="Erstellen"
        actions={
          <>
            <IconButton label="Mischen" onClick={onShuffle}>
              <Shuffle size={22} aria-hidden="true" />
            </IconButton>
            <button
              type="button"
              onClick={onSave}
              disabled={!canSave}
              className="pressable flex h-11 items-center gap-1.5 rounded-full bg-accent px-4 text-[15px] font-semibold text-white disabled:opacity-40"
            >
              <Bookmark size={17} strokeWidth={2.25} aria-hidden="true" />
              Speichern
            </button>
          </>
        }
      />
      <FullFit
        pieces={Object.fromEntries(
          SLOTS.flatMap((slot) => {
            const id = outfit[slot];
            const item = id ? choicesFor(slot, options).find((choice) => choice?.id === id) : null;
            return item ? [[slot, item]] : [];
          }),
        )}
      />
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
