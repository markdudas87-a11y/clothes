import { Trash2 } from 'lucide-react';
import { FullFit } from '../components/FullFit';
import { ScreenHeader } from '../components/ScreenHeader';
import { SLOTS, type Item, type SavedFit, type Slot } from '../lib/schema';

interface Props {
  fits: readonly SavedFit[];
  itemsById: ReadonlyMap<string, Item>;
  onWear: (fit: SavedFit) => void;
  onDelete: (fit: SavedFit) => void;
  onGoToFits: () => void;
}

const dateFormat = new Intl.DateTimeFormat('de-CH', { day: 'numeric', month: 'long' });

/** Home: every saved fit as a head-to-toe picture. Tap one to wear it in the builder. */
export function SavedScreen({ fits, itemsById, onWear, onDelete, onGoToFits }: Props) {
  return (
    <>
      <ScreenHeader eyebrow={fits.length === 1 ? '1 Fit' : `${fits.length} Fits`} title="Fits" />
      {fits.length === 0 ? (
        <div className="glass mx-6 rounded-[32px] p-6">
          <p className="text-[22px] font-bold">Noch keine Fits</p>
          <p className="mt-1 text-[15px] text-text-2">
            Stell unter Erstellen ein Outfit zusammen und tippe auf Speichern. Es erscheint dann
            hier.
          </p>
          <button
            type="button"
            onClick={onGoToFits}
            className="pressable mt-5 min-h-12 rounded-full bg-white px-6 text-[16px] font-bold text-black"
          >
            Fit erstellen
          </button>
        </div>
      ) : (
        <ul className="grid grid-cols-2 gap-x-4 gap-y-5 px-6">
          {fits.map((fit) => (
            <li key={fit.id} className="min-w-0">
              <FitCard
                fit={fit}
                itemsById={itemsById}
                onWear={() => onWear(fit)}
                onDelete={() => onDelete(fit)}
              />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

interface FitCardProps {
  fit: SavedFit;
  itemsById: ReadonlyMap<string, Item>;
  onWear: () => void;
  onDelete: () => void;
}

function FitCard({ fit, itemsById, onWear, onDelete }: FitCardProps) {
  const pieces: Partial<Record<Slot, Item>> = {};
  for (const slot of SLOTS) {
    const id = fit.outfit[slot];
    const item = id ? itemsById.get(id) : undefined;
    if (item) pieces[slot] = item;
  }

  return (
    <article className="relative" aria-label={fit.name}>
      <button type="button" onClick={onWear} className="pressable block w-full text-left">
        <FullFit pieces={pieces} className="tile rounded-[28px]" />
        <p className="mt-2.5 truncate text-[17px] font-semibold">{fit.name}</p>
        <p className="truncate text-[15px] text-text-2">
          {dateFormat.format(new Date(fit.createdAt))}
        </p>
      </button>
      <button
        type="button"
        onClick={onDelete}
        aria-label={`«${fit.name}» löschen`}
        className="glass pressable absolute top-1.5 right-1.5 grid size-8 place-items-center rounded-full text-text-2"
      >
        <Trash2 size={14} aria-hidden="true" />
      </button>
    </article>
  );
}
