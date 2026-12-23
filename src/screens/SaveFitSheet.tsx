import { useState, type FormEvent } from 'react';
import { BottomSheet } from '../components/BottomSheet';

interface Props {
  open: boolean;
  defaultName: string;
  summary: string;
  onSave: (name: string) => void;
  onClose: () => void;
}

export function SaveFitSheet({ open, defaultName, summary, onSave, onClose }: Props) {
  return (
    <BottomSheet open={open} title="Fit speichern" onClose={onClose}>
      <SaveForm defaultName={defaultName} summary={summary} onSave={onSave} />
    </BottomSheet>
  );
}

function SaveForm({ defaultName, summary, onSave }: Omit<Props, 'open' | 'onClose'>) {
  const [name, setName] = useState(defaultName);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSave(name.trim() || defaultName);
  };

  return (
    <form onSubmit={submit}>
      <p className="mb-4 text-[15px] text-text-2">{summary}</p>
      <label htmlFor="fit-name" className="eyebrow mb-2 block">
        Name
      </label>
      <input
        id="fit-name"
        value={name}
        onChange={(event) => setName(event.target.value)}
        maxLength={60}
        autoComplete="off"
        enterKeyHint="done"
        // Focus the field so the keyboard opens right away on phones.
        autoFocus
        className="min-h-12 w-full rounded-md border border-glass-border bg-black/40 px-4 text-[17px] text-text placeholder:text-text-3 focus-visible:outline-accent"
        placeholder={defaultName}
      />
      <button
        type="submit"
        className="pressable mt-5 min-h-12 w-full rounded-full bg-white text-[16px] font-bold text-black"
      >
        Speichern
      </button>
    </form>
  );
}
