import { z } from 'zod';

const requiredText = z.string().trim().min(1).max(300);
const text = z.string().trim().max(300);
const optionalText = z.string().trim().max(1000).nullable();

export const itemSchema = z.object({
  id: z.string().min(1).max(200),
  name: requiredText,
  status: text,
  category: text,
  color: text,
  size: optionalText,
  brand: optionalText,
  fit: optionalText,
  note: optionalText,
});

export type Item = z.infer<typeof itemSchema>;
export type ItemData = Omit<Item, 'id'>;

export const SLOTS = ['outer', 'top', 'bottom', 'shoes'] as const;
export type Slot = (typeof SLOTS)[number];

const itemRef = z.string().min(1).max(200).nullable();

export const outfitSchema = z.object({
  outer: itemRef,
  top: itemRef,
  bottom: itemRef,
  shoes: itemRef,
});

/** One item id per slot; null means the slot is empty ("Ohne Jacke"). */
export type Outfit = z.infer<typeof outfitSchema>;

export const savedFitSchema = z.object({
  id: z.string().min(1).max(100),
  name: requiredText.max(60),
  outfit: outfitSchema,
  createdAt: z.string().max(40),
});

export type SavedFit = z.infer<typeof savedFitSchema>;

export const catalogSchema = z.object({
  source: z.enum(['seed', 'import']),
  updatedAt: z.string().max(40),
  items: z.array(itemSchema).max(5000),
});

/** The clothes list plus where it came from: the snapshot bundled with the app, or a CSV import. */
export type Catalog = z.infer<typeof catalogSchema>;
