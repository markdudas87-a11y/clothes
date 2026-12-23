import { SLOTS, type Item, type Outfit, type Slot } from './schema';
import { isWearable, slotOf } from './slots';
import { compareText } from './text';

export type SlotOptions = Record<Slot, Item[]>;
export type Locks = Record<Slot, boolean>;

export const EMPTY_OUTFIT: Outfit = { outer: null, top: null, bottom: null, shoes: null };
export const NO_LOCKS: Locks = { outer: false, top: false, bottom: false, shoes: false };

/** Wearable items per slot, sorted by category and name. */
export function buildOptions(items: readonly Item[]): SlotOptions {
  const options: SlotOptions = { outer: [], top: [], bottom: [], shoes: [] };
  for (const item of items) {
    if (isWearable(item)) options[slotOf(item)].push(item);
  }
  for (const slot of SLOTS) {
    options[slot].sort(
      (a, b) => compareText(a.category, b.category) || compareText(a.name, b.name),
    );
  }
  return options;
}

/** The choices of a slot as shown in the builder: the outer layer can be left off. */
export function choicesFor(slot: Slot, options: SlotOptions): Array<Item | null> {
  return slot === 'outer' ? [null, ...options.outer] : options[slot];
}

/**
 * Keeps every slot that still points at a wearable item. Anything else falls back:
 * the outer layer to none, the other slots to their first option.
 */
export function resolveOutfit(outfit: Outfit, options: SlotOptions): Outfit {
  const resolved = { ...EMPTY_OUTFIT };
  for (const slot of SLOTS) {
    const id = outfit[slot];
    const available = options[slot].some((item) => item.id === id);
    if (available) resolved[slot] = id;
    else resolved[slot] = slot === 'outer' ? null : (options[slot][0]?.id ?? null);
  }
  return resolved;
}

/** Picks a new item for every unlocked slot, different from the current one where possible. */
export function shuffleOutfit(
  current: Outfit,
  options: SlotOptions,
  locks: Locks,
  random: () => number = Math.random,
): Outfit {
  const next = { ...current };
  for (const slot of SLOTS) {
    if (locks[slot]) continue;
    const ids = choicesFor(slot, options).map((item) => item?.id ?? null);
    const others = ids.length > 1 ? ids.filter((id) => id !== current[slot]) : ids;
    if (others.length === 0) continue;
    next[slot] = others[Math.floor(random() * others.length)] ?? null;
  }
  return next;
}

export function sameOutfit(a: Outfit, b: Outfit): boolean {
  return SLOTS.every((slot) => a[slot] === b[slot]);
}
