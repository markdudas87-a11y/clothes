import type { Item, ItemData } from './schema';
import { slugify } from './text';

/**
 * Ids come from name and colour, so the same sheet row always gets the same id.
 * That keeps photos and saved fits attached to an item across CSV imports.
 */
export function withIds(list: readonly ItemData[]): Item[] {
  const seen = new Map<string, number>();
  return list.map((data) => {
    const base = slugify(`${data.name} ${data.color}`) || 'teil';
    const count = (seen.get(base) ?? 0) + 1;
    seen.set(base, count);
    return { ...data, id: count === 1 ? base : `${base}-${count}` };
  });
}

/** "Les Deux • M"; without a brand the colour tells same-named items apart ("Polo-Shirt", "Blau"). */
export function metaLine(item: Item): string {
  return [item.brand || item.color, item.size]
    .filter((part): part is string => Boolean(part))
    .join(' • ');
}
