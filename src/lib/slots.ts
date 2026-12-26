import type { ItemData, Slot } from './schema';
import { normalize } from './text';

export const SLOT_LABEL: Record<Slot, string> = {
  outer: 'Jacke',
  top: 'Oberteil',
  bottom: 'Hose',
  shoes: 'Schuhe',
};

export const SLOT_PLURAL: Record<Slot, string> = {
  outer: 'Jacken',
  top: 'Oberteile',
  bottom: 'Hosen',
  shoes: 'Schuhe',
};

/** Which row of an outfit an item belongs in, from its sheet category (and name for cardigans). */
export function slotOf(item: Pick<ItemData, 'name' | 'category'>): Slot {
  const category = normalize(item.category);
  const name = normalize(item.name);
  if (/schuh|sneaker|stiefel|boot|sandal|loafer/.test(category)) return 'shoes';
  if (/hose|jeans|shorts|chino|rock/.test(category)) return 'bottom';
  if (/jacke|mantel|weste|parka|blazer/.test(category)) return 'outer';
  // A cardigan is filed as "Strick" in the sheet but is worn as an outer layer.
  if (/strickjacke|cardigan/.test(name)) return 'outer';
  return 'top';
}

export const OWNED_STATUS = 'Habe ich';
/** Things to buy: they show up in the wish list and can already be used in outfits. */
export const WISH_STATUS = 'Will ich kaufen';

export function isWish(item: Pick<ItemData, 'status'>): boolean {
  return normalize(item.status ?? '') === normalize(WISH_STATUS);
}

const BAD_FITS = new Set(['zu eng', 'zu weit']);

export interface NotWearable {
  /** Short label for a badge, e.g. "Zu eng". */
  badge: string;
  /** Full reason, e.g. "Sitz «Zu eng»". */
  reason: string;
}

/** Why an item is left out of outfits, or null if it can be worn. */
export function whyNotWearable(item: Pick<ItemData, 'status' | 'fit'>): NotWearable | null {
  if (item.status && normalize(item.status) !== normalize(OWNED_STATUS) && !isWish(item)) {
    return { badge: item.status, reason: `Status «${item.status}»` };
  }
  if (item.fit && BAD_FITS.has(normalize(item.fit))) {
    return { badge: item.fit, reason: `Sitz «${item.fit}»` };
  }
  return null;
}

export function isWearable(item: Pick<ItemData, 'status' | 'fit'>): boolean {
  return whyNotWearable(item) === null;
}
