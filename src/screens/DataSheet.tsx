import { useState, type ChangeEvent, type ReactNode } from 'react';
import { Download, FileUp, RotateCcw } from 'lucide-react';
import { BottomSheet } from '../components/BottomSheet';
import type { Backup } from '../lib/backup';
import { messageFor } from '../lib/errors';
import type { Catalog } from '../lib/schema';

export interface ImportSummary {
  total: number;
  added: number;
  removed: number;
}

interface Props {
  open: boolean;
  catalog: Catalog;
  onClose: () => void;
  onImportCsv: (file: File) => Promise<ImportSummary>;
  onExportBackup: () => Promise<void>;
  onReadBackup: (file: File) => Promise<Backup>;
  onRestoreBackup: (backup: Backup) => Promise<void>;
}

const dateFormat = new Intl.DateTimeFormat('de-CH', { dateStyle: 'long' });

export function DataSheet({ open, onClose, ...rest }: Props) {
  return (
    <BottomSheet open={open} title="Daten" onClose={onClose}>
      <DataPanel {...rest} />
    </BottomSheet>
  );
}

type Status =
  | { kind: 'idle' }
  | { kind: 'busy' }
  | { kind: 'done'; text: string }
  | { kind: 'error'; text: string };

function DataPanel({
  catalog,
  onImportCsv,
  onExportBackup,
  onReadBackup,
  onRestoreBackup,
}: Omit<Props, 'open' | 'onClose'>) {
  const [status, setStatus] = useState<Status>({ kind: 'idle' });
  const [pendingBackup, setPendingBackup] = useState<Backup | null>(null);
  const busy = status.kind === 'busy';

  const run = async (task: () => Promise<string | null>) => {
    setStatus({ kind: 'busy' });
    try {
      const text = await task();
      setStatus(text ? { kind: 'done', text } : { kind: 'idle' });
    } catch (cause) {
      setStatus({ kind: 'error', text: messageFor(cause) });
    }
  };

  const pickFile =
    (handler: (file: File) => Promise<string | null>) => (event: ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      event.target.value = '';
      if (file) void run(() => handler(file));
    };

  const importCsv = pickFile(async (file) => {
    const { total, added, removed } = await onImportCsv(file);
    return `${total} Teile übernommen • ${added} neu • ${removed} entfernt`;
  });

  const readBackup = pickFile(async (file) => {
    setPendingBackup(await onReadBackup(file));
    return null;
  });

  const source =
    catalog.source === 'seed'
      ? `Stand des Sheets vom ${dateFormat.format(new Date(catalog.updatedAt))}`
      : `Importiert am ${dateFormat.format(new Date(catalog.updatedAt))}`;

  return (
    <div className="flex flex-col gap-6">
      <p className="text-[15px] text-text-2">
        {catalog.items.length} Teile • {source}. Fotos und Fits bleiben auf diesem Gerät
        gespeichert.
      </p>

      <Section
        title="Sheet importieren"
        text="Lade dein Kleiderschrank-Sheet als CSV herunter und wähle die Datei hier aus. Fotos und gespeicherte Fits bleiben erhalten."
      >
        <FileButton
          icon={<FileUp size={19} aria-hidden="true" />}
          accept=".csv,text/csv,text/plain"
          disabled={busy}
          onChange={importCsv}
        >
          CSV auswählen
        </FileButton>
      </Section>

      <Section
        title="Backup"
        text="Sichert Teile, Fits und Fotos in einer Datei. Damit nimmst du alles auf ein anderes Gerät mit."
      >
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={() =>
              void run(async () => {
                await onExportBackup();
                return 'Backup heruntergeladen.';
              })
            }
            className="pressable flex min-h-12 items-center gap-2 rounded-full bg-white px-5 text-[16px] font-bold text-black disabled:opacity-50"
          >
            <Download size={19} aria-hidden="true" />
            Backup speichern
          </button>
          <FileButton
            icon={<RotateCcw size={19} aria-hidden="true" />}
            accept=".json,application/json"
            disabled={busy}
            onChange={readBackup}
            secondary
          >
            Backup laden
          </FileButton>
        </div>
      </Section>

      {pendingBackup && (
        <div className="rounded-lg border border-warn/40 bg-warn/10 p-4" role="alert">
          <p className="text-[16px] font-semibold">Backup wiederherstellen?</p>
          <p className="mt-1 text-[15px] text-text-2">
            Backup vom {dateFormat.format(new Date(pendingBackup.exportedAt))}:{' '}
            {pendingBackup.catalog.items.length} Teile, {pendingBackup.fits.length} Fits,{' '}
            {pendingBackup.photos.size} Fotos. Es ersetzt alles, was jetzt auf diesem Gerät ist.
          </p>
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                void run(async () => {
                  await onRestoreBackup(pendingBackup);
                  setPendingBackup(null);
                  return 'Backup wiederhergestellt.';
                })
              }
              className="pressable min-h-11 rounded-full bg-white px-5 text-[15px] font-bold text-black disabled:opacity-50"
            >
              Wiederherstellen
            </button>
            <button
              type="button"
              onClick={() => setPendingBackup(null)}
              className="pressable min-h-11 rounded-full bg-surface-2 px-5 text-[15px] font-semibold"
            >
              Abbrechen
            </button>
          </div>
        </div>
      )}

      <p aria-live="polite" className="min-h-6 text-[15px]">
        {status.kind === 'busy' && <span className="text-text-2">Einen Moment …</span>}
        {status.kind === 'done' && <span className="text-accent">{status.text}</span>}
        {status.kind === 'error' && <span className="text-warn">{status.text}</span>}
      </p>
    </div>
  );
}

function Section({ title, text, children }: { title: string; text: string; children: ReactNode }) {
  return (
    <section>
      <h3 className="text-[17px] font-semibold">{title}</h3>
      <p className="mt-1 mb-3 text-[15px] text-text-2">{text}</p>
      {children}
    </section>
  );
}

interface FileButtonProps {
  icon: ReactNode;
  accept: string;
  disabled: boolean;
  secondary?: boolean;
  onChange: (event: ChangeEvent<HTMLInputElement>) => void;
  children: ReactNode;
}

function FileButton({ icon, accept, disabled, secondary, onChange, children }: FileButtonProps) {
  return (
    <label
      className={`pressable flex min-h-12 w-fit cursor-pointer items-center gap-2 rounded-full px-5 text-[16px] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent ${
        secondary ? 'bg-surface-2 font-semibold' : 'bg-white font-bold text-black'
      } ${disabled ? 'pointer-events-none opacity-50' : ''}`}
    >
      {icon}
      {children}
      <input
        type="file"
        accept={accept}
        className="sr-only"
        onChange={onChange}
        disabled={disabled}
      />
    </label>
  );
}
