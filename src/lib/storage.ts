import { z } from 'zod';
import { SEED_ITEMS, SEED_UPDATED_AT } from '../data/seed';
import { EMPTY_OUTFIT } from './outfit';
import {
  catalogSchema,
  itemSchema,
  type Item,
  outfitSchema,
  savedFitSchema,
  type Catalog,
  type Outfit,
  type SavedFit,
} from './schema';

const KEYS = {
  catalog: 'kleiderschrank.catalog.v1',
  fits: 'kleiderschrank.fits.v1',
  outfit: 'kleiderschrank.outfit.v1',
  added: 'kleiderschrank.added.v1',
} as const;

// Storage can be blocked (private mode, sandboxed frames) or hold old data.
// Reads then fall back to defaults and writes are skipped, so the app keeps working in memory.
function read<T>(key: string, schema: z.ZodType<T>): T | null {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return null;
    const result = schema.safeParse(JSON.parse(raw));
    return result.success ? result.data : null;
  } catch {
    return null;
  }
}

function write(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // See above: nothing to do when storage is unavailable.
  }
}

export const SEED_CATALOG: Catalog = {
  source: 'seed',
  updatedAt: SEED_UPDATED_AT,
  items: SEED_ITEMS,
};

/** An imported list wins until the app ships a newer snapshot of the sheet. */
export function loadCatalog(): Catalog {
  const stored = read(KEYS.catalog, catalogSchema);
  if (stored?.source === 'import' && stored.updatedAt > SEED_UPDATED_AT) return stored;
  return SEED_CATALOG;
}

export function saveCatalog(catalog: Catalog): void {
  write(KEYS.catalog, catalog);
}

export function loadFits(): SavedFit[] {
  return read(KEYS.fits, z.array(savedFitSchema)) ?? [];
}

export function saveFits(fits: readonly SavedFit[]): void {
  write(KEYS.fits, fits);
}

export function loadOutfit(): Outfit {
  return read(KEYS.outfit, outfitSchema) ?? EMPTY_OUTFIT;
}

export function saveOutfit(outfit: Outfit): void {
  write(KEYS.outfit, outfit);
}

/** Pieces added in the app. They stay on this device, next to the list that ships with the app. */
export function loadAdded(): Item[] {
  return read(KEYS.added, z.array(itemSchema).max(2000)) ?? [];
}

export function saveAdded(items: readonly Item[]): void {
  write(KEYS.added, items);
}
