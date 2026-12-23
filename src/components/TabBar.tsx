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
  return (
    <nav
      aria-label="Hauptnavigation"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex justify-center pb-[calc(env(safe-area-inset-bottom)+14px)]"
    >
      <div className="glass pointer-events-auto flex gap-1 rounded-full p-1.5">
        {TABS.map(({ id, label, icon: Icon }) => {
          const isActive = id === active;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onChange(id)}
              aria-current={isActive ? 'page' : undefined}
              className={cn(
                'pressable flex min-h-13 min-w-[92px] flex-col items-center justify-center gap-0.5 rounded-full px-4 text-[11px] font-semibold',
                isActive ? 'bg-white/12 text-accent' : 'text-text',
              )}
            >
              <Icon size={22} strokeWidth={2} aria-hidden="true" />
              {label}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
