export interface ToastAction {
  label: string;
  run: () => void;
}

export interface ToastMessage {
  id: number;
  text: string;
  action?: ToastAction;
}

interface Props {
  toast: ToastMessage | null;
  onDismiss: () => void;
}

/** Short confirmation above the tab bar, with an optional action such as undo. */
export function Toast({ toast, onDismiss }: Props) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+100px)] z-40 flex justify-center px-6"
    >
      {toast && (
        <div
          key={toast.id}
          className="glass pointer-events-auto flex max-w-full items-center gap-3 rounded-full py-2 pr-2 pl-5 text-[15px]"
        >
          <span className="truncate">{toast.text}</span>
          {toast.action ? (
            <button
              type="button"
              onClick={() => {
                toast.action?.run();
                onDismiss();
              }}
              className="pressable min-h-11 shrink-0 rounded-full px-4 font-semibold text-accent"
            >
              {toast.action.label}
            </button>
          ) : (
            <span className="w-3" aria-hidden="true" />
          )}
        </div>
      )}
    </div>
  );
}
