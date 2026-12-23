import { Trash2 } from 'lucide-react';
import { ItemVisual } from '../components/ItemVisual';
import { IconButton, ScreenHeader } from '../components/ScreenHeader';
import { parsePalette, tileBackground } from '../lib/colors';
import { SLOTS, type Item, type SavedFit } from '../lib/schema';
import { SLOT_LABEL } from '../lib/slots';

interface Props {
  fits: readonly SavedFit[];
  itemsById: ReadonlyMap<string, Item>;
  photoUrls: Readonly<Record<string, string>>;
  onWear: (fit: SavedFit) => void;
  onDelete: (fit: SavedFit) => void;
  onGoToFits: () => void;
}

const dateFormat = new Intl.DateTimeFormat('de-CH', { day: 'numeric', month: 'long' });

export function SavedScreen({ fits, itemsById, photoUrls, onWear, onDelete, onGoToFits }: Props) {
  return (
    <>
      <ScreenHeader
        eyebrow={fits.length === 1 ? '1 Fit' : `${fits.length} Fits`}
        title="Gespeichert"
      />
      {fits.length === 0 ? (
        <div className="mx-6 rounded-xl border border-glass-border bg-surface p-6">
          <p className="text-[22px] font-bold">Noch keine Fits</p>
          <p className="mt-1 text-[15px] text-text-2">
            Stell im Tab Fits ein Outfit zusammen und tippe auf Speichern. Es erscheint dann hier.
          </p>
          <button
            type="button"
            onClick={onGoToFits}
            className="pressable mt-5 min-h-12 rounded-full bg-white px-6 text-[16px] font-bold text-black"
          >
            Fit zusammenstellen
          </button>
        </div>
      ) : (
        <ul className="flex flex-col gap-4 px-6">
          {fits.map((fit) => (
            <li key={fit.id}>
              <FitCard
                fit={fit}
                itemsById={itemsById}
                photoUrls={photoUrls}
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
  photoUrls: Readonly<Record<string, string>>;
  onWear: () => void;
  onDelete: () => void;
}

function FitCard({ fit, itemsById, photoUrls, onWear, onDelete }: FitCardProps) {
  const items = SLOTS.map((slot) => {
    const id = fit.outfit[slot];
    return { slot, id, item: id ? itemsById.get(id) : undefined };
  });
  const lead =
    items.find(({ slot }) => slot === 'top')?.item ?? items.find(({ item }) => item)?.item;
  const background = tileBackground(parsePalette(lead?.color ?? '').colors[0]);
  const names = items.flatMap(({ item }) => (item ? [item.name] : []));

  return (
    <article
      className="flex gap-4 rounded-xl border border-glass-border p-4"
      style={{ background }}
      aria-label={fit.name}
    >
      <div className="grid size-32 shrink-0 grid-cols-2 gap-1.5">
        {items.map(({ slot, id, item }) =>
          item ? (
            <ItemVisual
              key={slot}
              item={item}
              photoUrl={photoUrls[item.id]}
              className="rounded-md"
            />
          ) : (
            <div
              key={slot}
              className="grid place-items-center rounded-md border border-dashed border-white/15 text-center text-[11px] text-text-3"
            >
              {id ? 'Fehlt' : `Ohne ${SLOT_LABEL[slot]}`}
            </div>
          ),
        )}
      </div>
      <div className="flex min-w-0 flex-1 flex-col">
        <p className="eyebrow">{dateFormat.format(new Date(fit.createdAt))}</p>
        <h2 className="truncate text-[24px] leading-tight font-semibold">{fit.name}</h2>
        <p className="mt-0.5 line-clamp-2 text-[14px] text-text-2">{names.join(' • ')}</p>
        <div className="mt-auto flex items-center gap-2 pt-3">
          <button
            type="button"
            onClick={onWear}
            className="pressable min-h-11 rounded-full bg-white px-5 text-[15px] font-bold text-black"
          >
            Anziehen
          </button>
          <IconButton
            label={`«${fit.name}» löschen`}
            onClick={onDelete}
            className="size-11 bg-black/35"
          >
            <Trash2 size={18} aria-hidden="true" />
          </IconButton>
        </div>
      </div>
    </article>
  );
}
