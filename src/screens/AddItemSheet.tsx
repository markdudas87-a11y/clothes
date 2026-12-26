import { useState, type ChangeEvent, type FormEvent, type ReactNode } from 'react';
import { Camera, X } from 'lucide-react';
import { BottomSheet } from '../components/BottomSheet';
import { messageFor } from '../lib/errors';
import type { Item, ItemData } from '../lib/schema';
import { OWNED_STATUS, WISH_STATUS } from '../lib/slots';
import { cn } from '../lib/text';

interface Props {
  open: boolean;
  onAdd: (data: ItemData, photo: File | null) => Promise<Item>;
  onClose: () => void;
}

/** The sheet category for each kind; slotOf() turns it back into the outfit row. */
const KINDS = [
  { label: 'Jacke', category: 'Jacke / Mantel' },
  { label: 'Oberteil', category: 'Oberteil' },
  { label: 'Hose', category: 'Hose' },
  { label: 'Schuhe', category: 'Schuhe' },
] as const;

export function AddItemSheet({ open, onAdd, onClose }: Props) {
  return (
    <BottomSheet open={open} title="Teil hinzufügen" onClose={onClose}>
      <AddForm onAdd={onAdd} onDone={onClose} />
    </BottomSheet>
  );
}

function AddForm({ onAdd, onDone }: { onAdd: Props['onAdd']; onDone: () => void }) {
  const [name, setName] = useState('');
  const [kind, setKind] = useState<(typeof KINDS)[number]['category']>('Oberteil');
  const [color, setColor] = useState('');
  const [brand, setBrand] = useState('');
  const [size, setSize] = useState('');
  const [status, setStatus] = useState<string>(OWNED_STATUS);
  const [photo, setPhoto] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pickPhoto = (event: ChangeEvent<HTMLInputElement>) => {
    setPhoto(event.target.files?.[0] ?? null);
    event.target.value = '';
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!name.trim()) {
      setError('Gib dem Teil einen Namen.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await onAdd(
        {
          name: name.trim(),
          category: kind,
          color: color.trim(),
          brand: brand.trim() || null,
          size: size.trim() || null,
          status,
          fit: null,
          note: null,
        },
        photo,
      );
      onDone();
    } catch (cause) {
      setError(messageFor(cause));
      setBusy(false);
    }
  };

  return (
    <form onSubmit={(event) => void submit(event)} noValidate>
      <Field label="Name" htmlFor="add-name">
        <input
          id="add-name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          maxLength={120}
          autoComplete="off"
          placeholder="z. B. Leinenhemd"
          className={INPUT}
        />
      </Field>

      <Field label="Art">
        <Choice
          options={KINDS.map((k) => ({ value: k.category, label: k.label }))}
          value={kind}
          onChange={(value) => setKind(value as typeof kind)}
        />
      </Field>

      <Field label="Status">
        <Choice
          options={[
            { value: OWNED_STATUS, label: 'Habe ich' },
            { value: WISH_STATUS, label: 'Will ich kaufen' },
          ]}
          value={status}
          onChange={setStatus}
        />
      </Field>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Farbe" htmlFor="add-color">
          <input
            id="add-color"
            value={color}
            onChange={(event) => setColor(event.target.value)}
            maxLength={60}
            autoComplete="off"
            placeholder="Beige"
            className={INPUT}
          />
        </Field>
        <Field label="Grösse" htmlFor="add-size">
          <input
            id="add-size"
            value={size}
            onChange={(event) => setSize(event.target.value)}
            maxLength={20}
            autoComplete="off"
            placeholder="M"
            className={INPUT}
          />
        </Field>
      </div>

      <Field label="Marke" htmlFor="add-brand">
        <input
          id="add-brand"
          value={brand}
          onChange={(event) => setBrand(event.target.value)}
          maxLength={60}
          autoComplete="off"
          placeholder="Optional"
          className={INPUT}
        />
      </Field>

      <Field label="Foto">
        {photo ? (
          <div className="flex min-h-12 items-center gap-3 rounded-[14px] bg-white/8 pr-1.5 pl-4">
            <span className="min-w-0 flex-1 truncate text-[15px]">{photo.name}</span>
            <button
              type="button"
              onClick={() => setPhoto(null)}
              aria-label="Foto entfernen"
              className="pressable grid size-9 place-items-center rounded-full bg-[rgb(118_118_128/0.24)] text-text-2"
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>
        ) : (
          <label className="pressable flex min-h-12 cursor-pointer items-center gap-2 rounded-full bg-[rgb(118_118_128/0.24)] px-5 text-[16px] font-semibold has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent">
            <Camera size={19} aria-hidden="true" />
            Foto wählen (optional)
            <input type="file" accept="image/*" className="sr-only" onChange={pickPhoto} />
          </label>
        )}
      </Field>

      {error && (
        <p role="alert" className="mb-3 text-[15px] text-warn">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={busy}
        className="pressable mt-2 min-h-12 w-full rounded-full bg-accent text-[16px] font-semibold text-white disabled:opacity-50"
      >
        {busy ? 'Speichert …' : 'Hinzufügen'}
      </button>
    </form>
  );
}

const INPUT =
  'min-h-12 w-full rounded-[14px] bg-white/8 px-4 text-[17px] text-text placeholder:text-text-3 focus-visible:outline-accent';

function Field({
  label,
  htmlFor,
  children,
}: {
  label: string;
  htmlFor?: string;
  children: ReactNode;
}) {
  return (
    <div className="mb-4">
      {htmlFor ? (
        <label htmlFor={htmlFor} className="mb-1.5 block text-[13px] font-semibold text-text-2">
          {label}
        </label>
      ) : (
        <p className="mb-1.5 text-[13px] font-semibold text-text-2">{label}</p>
      )}
      {children}
    </div>
  );
}

/** iOS-style segmented choice: one pill per option, the chosen one in the accent colour. */
function Choice({
  options,
  value,
  onChange,
}: {
  options: ReadonlyArray<{ value: string; label: string }>;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2" role="radiogroup">
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(option.value)}
            className={cn(
              'pressable min-h-10 rounded-full px-4 text-[15px] font-semibold',
              active ? 'bg-accent text-white' : 'bg-white/10 text-text',
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
