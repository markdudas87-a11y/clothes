import { useCallback, useEffect, useRef, useState } from 'react';
import type { ToastAction, ToastMessage } from '../components/Toast';

const VISIBLE_MS = 4500;

export function useToast() {
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const nextId = useRef(0);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(
      () => setToast((current) => (current?.id === toast.id ? null : current)),
      VISIBLE_MS,
    );
    return () => clearTimeout(timer);
  }, [toast]);

  const show = useCallback((text: string, action?: ToastAction) => {
    nextId.current += 1;
    setToast({ id: nextId.current, text, action });
  }, []);

  const dismiss = useCallback(() => setToast(null), []);

  return { toast, show, dismiss };
}
