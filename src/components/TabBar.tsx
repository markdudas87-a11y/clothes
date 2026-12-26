import { Bookmark, Layers, Shirt, type LucideIcon } from 'lucide-react';
import { cn } from '../lib/text';

export type Tab = 'fits' | 'wardrobe' | 'saved';

const TABS: ReadonlyArray<{ id: Tab; label: string; icon: LucideIcon }> = [
  { id: 'fits', label: 'Fits', icon: Layers },
  { id: 'wardrobe', label: 'Schrank', icon: Shirt },
  { id: 'saved', label: 'Gespeichert', icon: Bookmark },
];

interface Props {
  active: Tab;
  onChange: (tab: Tab) => void;
}

export function TabBar({ active, onChange }: Props) {
  const index = Math.max(
    0,
    TABS.findIndex((t) => t.id === active),
  );
  return (
    <nav
      aria-label="Hauptnavigation"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex justify-center pb-[calc(env(safe-area-inset-bottom)+10px)]"
    >
      <div className="tabbar glass pointer-events-auto relative grid grid-cols-[repeat(3,92px)] rounded-full p-1">
        {/* The lens slides to the active tab with a spring, like in Hearth. */}
        <span
          aria-hidden="true"
          className="lens absolute top-1 left-1 h-14 w-[92px] rounded-full"
          style={{ transform: `translateX(${index * 92}px)` }}
        />
        {TABS.map(({ id, label, icon: Icon }) => {
          const isActive = id === active;
          return (
            <button
              key={id}
              type="button"
              // Switch on touch down like Hearth; the click covers the keyboard.
              onPointerDown={(event) => {
                if (event.button === 0) onChange(id);
              }}
              onClick={() => onChange(id)}
              aria-current={isActive ? 'page' : undefined}
              className={cn(
                'relative z-[1] flex h-14 flex-col items-center justify-center gap-0.5 text-[11px] leading-[13px] font-semibold tracking-[0.06px] transition-colors duration-300',
                isActive ? 'text-accent' : 'text-text',
              )}
            >
              <Icon size={24} strokeWidth={isActive ? 2.25 : 1.75} aria-hidden="true" />
              {label}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
