import { useEffect, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';

interface Props {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
}

/**
 * Modal bottom sheet on the native <dialog>: focus stays inside, Escape closes it,
 * and a tap on the dimmed backdrop closes it too.
 */
export function BottomSheet({ open, title, onClose, children }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      aria-label={title}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      className="sheet glass m-0 mx-auto mt-auto max-h-[92dvh] w-full max-w-[480px] overflow-y-auto rounded-t-xl border-b-0 bg-surface/90 p-0 text-text"
    >
      <div className="px-6 pt-3 pb-[calc(env(safe-area-inset-bottom)+28px)]">
        <div className="mx-auto mb-2 h-1.5 w-10 rounded-full bg-white/20" aria-hidden="true" />
        <div className="mb-4 flex items-center justify-between gap-4">
          <h2 className="truncate text-[22px] font-bold tracking-[-0.01em]">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Schliessen"
            className="pressable grid size-11 shrink-0 place-items-center rounded-full bg-surface-2"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>
        {open && children}
      </div>
    </dialog>
  );
}
