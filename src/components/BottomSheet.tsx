import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { spring, type Spring } from '../lib/spring';

interface Props {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
}

interface Drag {
  start: number;
  y0: number;
  samples: Array<{ y: number; t: number }>;
}

/**
 * Modal bottom sheet on the native <dialog>, moved like the one in Hearth: it follows the
 * finger 1:1, rubber-bands at the top, and a flick or a long pull closes it with the same
 * speed. Focus stays inside, Escape and a tap on the dimmed backdrop close it too.
 */
export function BottomSheet({ open, title, onClose, children }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const anim = useRef<Spring | null>(null);
  const y = useRef(0);
  const drag = useRef<Drag | null>(null);
  const closing = useRef(false);
  const openRef = useRef(open);
  const onCloseRef = useRef(onClose);
  // Keep the last title and content on screen while the sheet slides away.
  const [kept, setKept] = useState({ title, children });
  const [shown, setShown] = useState(open);
  if (open && (kept.title !== title || kept.children !== children)) setKept({ title, children });
  if (open && !shown) setShown(true);

  useEffect(() => {
    openRef.current = open;
    onCloseRef.current = onClose;
  });

  const setY = (value: number) => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    y.current = value;
    dialog.style.transform = `translateY(${value}px)`;
    const height = dialog.offsetHeight || 1;
    dialog.style.setProperty('--p', String(Math.min(1, Math.max(0, 1 - value / height))));
  };

  const animateTo = (to: number, velocity = 0, bounce = false, onDone?: () => void) => {
    anim.current?.stop();
    anim.current = spring({
      from: y.current,
      to,
      velocity,
      response: 0.42,
      damping: bounce ? 0.82 : 1,
      onUpdate: setY,
      onDone,
    });
  };

  // Slide down with the given speed, then close the dialog; its close event tells the parent.
  const slideClosed = (velocity = 0) => {
    const dialog = dialogRef.current;
    if (!dialog?.open || closing.current) return;
    closing.current = true;
    drag.current = null;
    animateTo(dialog.offsetHeight, Math.max(0, velocity), false, () => dialog.close());
  };

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      closing.current = false;
      dialog.showModal();
      bodyRef.current?.scrollTo(0, 0);
      setY(dialog.offsetHeight);
      animateTo(0);
    }
    if (!open && dialog.open) slideClosed();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the helpers only touch refs
  }, [open]);

  useEffect(() => () => anim.current?.stop(), []);

  const release = (samples: Drag['samples']) => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const a = samples[0];
    const b = samples[samples.length - 1];
    const v = a && b ? (b.y - a.y) / Math.max(1, b.t - a.t) : 0; // px per ms
    const projected = y.current + v * 220;
    if (projected > dialog.offsetHeight * 0.5) slideClosed(v * 1000);
    else animateTo(0, v * 1000, Math.abs(v) > 0.8);
  };

  const moveTo = (clientY: number, timeStamp: number) => {
    const d = drag.current;
    if (!d) return;
    let next = d.y0 + (clientY - d.start);
    if (next < 0) next = -18 * Math.log1p(-next / 18);
    setY(next);
    d.samples.push({ y: clientY, t: timeStamp });
    if (d.samples.length > 5) d.samples.shift();
  };

  const endDrag = () => {
    const d = drag.current;
    if (!d) return;
    drag.current = null;
    release(d.samples);
  };

  // Like iOS: pulling down on the content while it is scrolled to the top moves the sheet.
  useEffect(() => {
    const body = bodyRef.current;
    if (!body) return;
    let touch: { y: number; active: boolean; skip: boolean } | null = null;
    const start = (e: TouchEvent) => {
      const t = e.touches[0];
      if (!t || e.touches.length > 1 || closing.current) {
        touch = null;
        return;
      }
      const skip = !!(e.target as Element).closest('input[type="range"], textarea, select');
      touch = { y: t.clientY, active: false, skip };
    };
    const move = (e: TouchEvent) => {
      const t = e.touches[0];
      if (!touch || touch.skip || !t) return;
      if (!touch.active) {
        if (t.clientY < touch.y || body.scrollTop > 0) {
          touch.skip = true; // a normal scroll: leave it to the list
          return;
        }
        if (t.clientY - touch.y < 6) return;
        touch.active = true;
        anim.current?.stop();
        drag.current = { start: t.clientY, y0: y.current, samples: [] };
      }
      e.preventDefault();
      moveTo(t.clientY, e.timeStamp);
    };
    const end = () => {
      if (touch?.active) endDrag();
      touch = null;
    };
    body.addEventListener('touchstart', start, { passive: true });
    body.addEventListener('touchmove', move, { passive: false });
    body.addEventListener('touchend', end);
    body.addEventListener('touchcancel', end);
    return () => {
      body.removeEventListener('touchstart', start);
      body.removeEventListener('touchmove', move);
      body.removeEventListener('touchend', end);
      body.removeEventListener('touchcancel', end);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the handlers only touch refs
  }, []);

  return (
    <dialog
      ref={dialogRef}
      aria-label={kept.title}
      onCancel={(event) => {
        event.preventDefault();
        slideClosed();
      }}
      onClose={() => {
        anim.current?.stop();
        closing.current = false;
        setShown(false);
        if (openRef.current) onCloseRef.current();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) slideClosed();
      }}
      className="sheet glass m-0 mx-auto mt-auto max-h-[calc(100dvh-env(safe-area-inset-top)-12px)] w-full max-w-[560px] flex-col overflow-hidden rounded-t-[34px] p-0 text-text open:flex"
    >
      <div
        className="shrink-0 cursor-grab touch-none select-none"
        onPointerDown={(event) => {
          if ((event.target as Element).closest('button') || closing.current) return;
          anim.current?.stop();
          drag.current = {
            start: event.clientY,
            y0: y.current,
            samples: [{ y: event.clientY, t: event.timeStamp }],
          };
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerMove={(event) => moveTo(event.clientY, event.timeStamp)}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onLostPointerCapture={endDrag}
      >
        <div className="grid h-5 place-items-center" aria-hidden="true">
          <div className="h-[5px] w-9 rounded-full bg-[rgb(235_235_245/0.3)]" />
        </div>
        <div className="flex items-center gap-3 px-5 pt-1 pb-3">
          <h2 className="min-w-0 flex-1 truncate text-[17px] leading-[22px] font-semibold tracking-[-0.4px]">
            {kept.title}
          </h2>
          <button
            type="button"
            onClick={() => slideClosed()}
            aria-label="Schliessen"
            className="pressable grid size-11 shrink-0 place-items-center rounded-full bg-[rgb(118_118_128/0.24)] text-text-2"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>
      </div>
      <div
        ref={bodyRef}
        className="min-h-0 flex-1 touch-pan-y overflow-y-auto overscroll-contain px-5 pt-2 pb-[calc(env(safe-area-inset-bottom)+32px)]"
      >
        {(open || shown) && kept.children}
      </div>
    </dialog>
  );
}
