import { useLayoutEffect, useRef, type KeyboardEvent } from 'react';
import { ChevronLeft, ChevronRight, Lock, LockOpen } from 'lucide-react';
import { ItemVisual } from '../components/ItemVisual';
import type { Item } from '../lib/schema';
import { cn } from '../lib/text';

export const TILE_WIDTH = 140;
const GAP = 14;
const STEP = TILE_WIDTH + GAP;

interface Props {
  label: string;
  emptyText: string;
  choices: Array<Item | null>;
  selectedIndex: number;
  height: number;
  locked: boolean;
  photoUrls: Readonly<Record<string, string>>;
  onToggleLock: () => void;
  onSelectIndex: (index: number) => void;
  onOpenItem: (item: Item) => void;
}

function scrollBehavior(): ScrollBehavior {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
}

/**
 * One row of the outfit builder: a snapping carousel where the centred tile is the choice.
 * Swiping selects as you go; a selection made elsewhere (shuffle, buttons) scrolls the row.
 */
export function SlotRow({
  label,
  emptyText,
  choices,
  selectedIndex,
  height,
  locked,
  photoUrls,
  onToggleLock,
  onSelectIndex,
  onOpenItem,
}: Props) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const hasPositioned = useRef(false);
  // The index the user's own scrolling picked, so the effect below does not scroll against them.
  const userIndex = useRef<number | null>(null);

  useLayoutEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    const target = selectedIndex * STEP;
    if (!hasPositioned.current) {
      scroller.scrollLeft = target;
      hasPositioned.current = true;
      return;
    }
    const fromUser = userIndex.current === selectedIndex;
    userIndex.current = null;
    if (!fromUser && Math.abs(scroller.scrollLeft - target) > 1) {
      scroller.scrollTo({ left: target, behavior: scrollBehavior() });
    }
  }, [selectedIndex]);

  const handleScroll = () => {
    const scroller = scrollerRef.current;
    if (!scroller || choices.length === 0) return;
    const index = Math.min(choices.length - 1, Math.max(0, Math.round(scroller.scrollLeft / STEP)));
    if (index !== selectedIndex) {
      userIndex.current = index;
      onSelectIndex(index);
    }
  };

  const select = (index: number) => {
    if (index >= 0 && index < choices.length) onSelectIndex(index);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'ArrowRight') select(selectedIndex + 1);
    else if (event.key === 'ArrowLeft') select(selectedIndex - 1);
    else return;
    event.preventDefault();
  };

  const selected = choices[selectedIndex];

  return (
    <section aria-label={label} className="mb-4">
      <div className="flex items-center justify-between px-6">
        <h2 className="text-[17px] leading-[22px] font-semibold tracking-[-0.02em]">{label}</h2>
        <button
          type="button"
          onClick={onToggleLock}
          aria-pressed={locked}
          aria-label={locked ? `${label} entsperren` : `${label} beim Mischen behalten`}
          title={locked ? 'Bleibt beim Mischen' : 'Beim Mischen behalten'}
          className={cn(
            'pressable -mr-2.5 grid size-11 place-items-center rounded-full',
            locked ? 'text-accent' : 'text-text-3',
          )}
        >
          {locked ? (
            <Lock size={17} aria-hidden="true" />
          ) : (
            <LockOpen size={17} aria-hidden="true" />
          )}
        </button>
      </div>

      {choices.length === 0 ? (
        <div
          className="mx-auto grid place-items-center rounded-lg border border-dashed border-white/15 px-4 text-center text-[15px] text-text-2"
          style={{ width: TILE_WIDTH, height }}
        >
          {emptyText}
        </div>
      ) : (
        <div className="relative">
          <div
            ref={scrollerRef}
            onScroll={handleScroll}
            onKeyDown={handleKeyDown}
            className="no-scrollbar snap-x snap-mandatory overflow-x-auto overscroll-x-contain"
          >
            <ul
              className="flex w-max"
              // Percent padding resolves against the scroller's width, so the first and last tile can centre.
              style={{ gap: GAP, paddingInline: `calc(50% - ${TILE_WIDTH / 2}px)` }}
            >
              {choices.map((item, index) => {
                const isSelected = index === selectedIndex;
                return (
                  <li key={item?.id ?? 'none'} className="snap-center">
                    <button
                      type="button"
                      onClick={() => {
                        if (!isSelected) select(index);
                        else if (item) onOpenItem(item);
                      }}
                      aria-label={
                        (item ? item.name : `Ohne ${label}`) + (isSelected ? ', gewählt' : '')
                      }
                      aria-current={isSelected ? 'true' : undefined}
                      className={cn(
                        'block rounded-lg transition-[scale,opacity] duration-300',
                        isSelected ? 'scale-100 opacity-100' : 'scale-[0.84] opacity-45',
                      )}
                      style={{ width: TILE_WIDTH, height }}
                    >
                      {item ? (
                        <ItemVisual
                          item={item}
                          photoUrl={photoUrls[item.id]}
                          className="h-full w-full rounded-lg"
                        />
                      ) : (
                        <span className="grid h-full w-full place-items-center rounded-lg border border-dashed border-white/20 text-[15px] font-semibold text-text-2">
                          Ohne
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
          <RowArrow
            side="left"
            disabled={selectedIndex <= 0}
            onClick={() => select(selectedIndex - 1)}
          />
          <RowArrow
            side="right"
            disabled={selectedIndex >= choices.length - 1}
            onClick={() => select(selectedIndex + 1)}
          />
        </div>
      )}

      <p className="mt-2 truncate px-6 text-center text-[15px] text-text-2">
        {selected ? selected.name : choices.length > 0 ? `Ohne ${label}` : '\u00a0'}
      </p>
    </section>
  );
}

function RowArrow({
  side,
  disabled,
  onClick,
}: {
  side: 'left' | 'right';
  disabled: boolean;
  onClick: () => void;
}) {
  const Icon = side === 'left' ? ChevronLeft : ChevronRight;
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={side === 'left' ? 'Vorheriges Teil' : 'Nächstes Teil'}
      className={cn(
        'glass pressable absolute top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-full disabled:opacity-0',
        side === 'left' ? 'left-3' : 'right-3',
      )}
    >
      <Icon size={20} aria-hidden="true" />
    </button>
  );
}
