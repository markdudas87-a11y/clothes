import { useState, type ChangeEvent } from 'react';
import { Camera, Layers, Trash2, Undo2 } from 'lucide-react';
import { BottomSheet } from '../components/BottomSheet';
import { ItemVisual } from '../components/ItemVisual';
import { messageFor } from '../lib/errors';
import type { Item } from '../lib/schema';
import { SLOT_LABEL, slotOf, whyNotWearable } from '../lib/slots';

interface Props {
  item: Item | null;
  photoUrl?: string;
  onClose: () => void;
  onSetPhoto: (item: Item, file: File) => Promise<void>;
  /** Resolves to a function that puts the photo back. */
  onRemovePhoto: (item: Item) => Promise<() => Promise<void>>;
  onTryOn: (item: Item) => void;
  /** Only for pieces added on this device. */
  onDelete?: (item: Item) => void;
}

export function ItemSheet({
  item,
  photoUrl,
  onClose,
  onSetPhoto,
  onRemovePhoto,
  onTryOn,
  onDelete,
}: Props) {
  return (
    <BottomSheet open={item !== null} title={item?.name ?? ''} onClose={onClose}>
      {item && (
        // Keyed so the busy and error state start fresh for every item.
        <ItemDetails
          key={item.id}
          item={item}
          photoUrl={photoUrl}
          onSetPhoto={onSetPhoto}
          onRemovePhoto={onRemovePhoto}
          onTryOn={onTryOn}
          onDelete={onDelete}
        />
      )}
    </BottomSheet>
  );
}

function ItemDetails({
  item,
  photoUrl,
  onSetPhoto,
  onRemovePhoto,
  onTryOn,
  onDelete,
}: Omit<Props, 'item' | 'onClose'> & { item: Item }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [undoRemove, setUndoRemove] = useState<(() => Promise<void>) | null>(null);
  const notWearable = whyNotWearable(item);

  const run = async (task: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await task();
    } catch (cause) {
      setError(messageFor(cause));
    } finally {
      setBusy(false);
    }
  };

  const handleFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    // Reset so choosing the same file again still fires a change event.
    event.target.value = '';
    if (!file) return;
    setUndoRemove(null);
    void run(() => onSetPhoto(item, file));
  };

  const removePhoto = () =>
    run(async () => {
      const undo = await onRemovePhoto(item);
      // A function in state must be wrapped, or React would call it as an updater.
      setUndoRemove(() => undo);
    });

  const restorePhoto = () =>
    run(async () => {
      await undoRemove?.();
      setUndoRemove(null);
    });

  const facts: Array<[string, string | null]> = [
    ['Kategorie', item.category],
    ['Farbe', item.color],
    ['Grösse', item.size],
    ['Marke', item.brand],
    ['Sitz', item.fit],
    ['Status', item.status],
    ['Notiz', item.note],
  ];

  return (
    <>
      <ItemVisual
        item={item}
        photoUrl={photoUrl}
        className="mx-auto aspect-square w-full max-w-[340px] rounded-xl"
      />

      <div className="mt-5 flex flex-wrap gap-2">
        <label
          className={`pressable flex min-h-12 cursor-pointer items-center gap-2 rounded-full bg-white px-5 text-[16px] font-bold text-black has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent ${busy ? 'pointer-events-none opacity-50' : ''}`}
        >
          <Camera size={19} aria-hidden="true" />
          {busy ? 'Speichert …' : photoUrl ? 'Foto ersetzen' : 'Foto hinzufügen'}
          <input
            type="file"
            accept="image/*"
            className="sr-only"
            onChange={handleFile}
            disabled={busy}
          />
        </label>
        {photoUrl && (
          <button
            type="button"
            disabled={busy}
            onClick={() => void removePhoto()}
            className="pressable flex min-h-12 items-center gap-2 rounded-full bg-surface-2 px-5 text-[16px] font-semibold disabled:opacity-50"
          >
            <Trash2 size={18} aria-hidden="true" />
            Foto entfernen
          </button>
        )}
        {!photoUrl && undoRemove && (
          <button
            type="button"
            disabled={busy}
            onClick={() => void restorePhoto()}
            className="pressable flex min-h-12 items-center gap-2 rounded-full bg-surface-2 px-5 text-[16px] font-semibold text-accent disabled:opacity-50"
          >
            <Undo2 size={18} aria-hidden="true" />
            Foto zurückholen
          </button>
        )}
      </div>
      {error && (
        <p role="alert" className="mt-3 text-[15px] text-warn">
          {error}
        </p>
      )}

      <dl className="mt-6 divide-y divide-white/8 rounded-lg bg-surface-2/60 px-4">
        {facts
          .filter((fact): fact is [string, string] => Boolean(fact[1]))
          .map(([label, value]) => (
            <div key={label} className="flex gap-4 py-3 text-[16px]">
              <dt className="w-24 shrink-0 text-text-2">{label}</dt>
              <dd className="min-w-0 break-words">{value}</dd>
            </div>
          ))}
      </dl>

      {notWearable ? (
        <p className="mt-5 text-[15px] text-text-2">
          Wird nicht für Fits vorgeschlagen: {notWearable.reason}.
        </p>
      ) : (
        <button
          type="button"
          onClick={() => onTryOn(item)}
          className="pressable mt-5 flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-accent text-[16px] font-bold text-white"
        >
          <Layers size={19} aria-hidden="true" />
          Als {SLOT_LABEL[slotOf(item)]} im Fit anprobieren
        </button>
      )}

      {onDelete && (
        <button
          type="button"
          onClick={() => onDelete(item)}
          className="pressable mt-3 flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-[rgb(118_118_128/0.24)] text-[16px] font-semibold text-warn"
        >
          <Trash2 size={18} aria-hidden="true" />
          Teil löschen
        </button>
      )}
    </>
  );
}
