import type { ItemData } from './schema';
import { slotOf } from './slots';
import { normalize } from './text';

export type Neck = 'crew' | 'v' | 'polo' | 'shirt' | 'cardigan';

export interface TopSpec {
  kind: 'top';
  sleeve: 'short' | 'long';
  neck: Neck;
  knit: boolean;
  texture: 'none' | 'waffle' | 'cable';
  chest: 'none' | 'small' | 'print';
}

export type GarmentSpec =
  | TopSpec
  | { kind: 'vest'; chest: boolean }
  | { kind: 'coat'; long: boolean }
  | { kind: 'pants'; wide: boolean; pleats: boolean; jeans: boolean; crease: boolean }
  | { kind: 'shoe'; runner: boolean; whiteSole: boolean };

/** Reads the sheet's free text (name, category, note) to decide how to draw an item. */
export function describeGarment(item: ItemData): GarmentSpec {
  const text = normalize([item.name, item.category, item.note ?? ''].join(' '));
  const withBrand = `${text} ${normalize(item.brand ?? '')}`;

  switch (slotOf(item)) {
    case 'shoes':
      return {
        kind: 'shoe',
        runner: /new balance|asics|runner|running|trail|\b\d{3,4}r?\b/.test(withBrand),
        whiteSole: /weiss\w* sohle|white sole/.test(text),
      };
    case 'bottom':
      return {
        kind: 'pants',
        wide: /wide|weit/.test(text),
        pleats: /bundfalte|pleat/.test(text),
        jeans: /jeans|denim|\b5\d\d\b/.test(text),
        crease: /anzug|stoffhose|suit/.test(text),
      };
    case 'outer':
      if (/strickjacke|cardigan/.test(text)) return describeTop(item, text);
      if (/weste|vest|gilet/.test(text)) {
        return { kind: 'vest', chest: /stickerei|logo|motiv|patch/.test(text) };
      }
      return { kind: 'coat', long: /mantel|coat|parka|trench/.test(text) };
    case 'top':
      return describeTop(item, text);
  }
}

function describeTop(item: ItemData, text: string): TopSpec {
  const category = normalize(item.category);
  const short =
    /kurzarm|short sleeve|t-shirt|\btee\b|polo-shirt|tank/.test(text) ||
    category === 't-shirt' ||
    category === 'polo';

  let neck: Neck = 'crew';
  if (/strickjacke|cardigan/.test(text)) neck = 'cardigan';
  else if (/polo/.test(text)) neck = 'polo';
  else if (category === 'hemd' || /\bhemd\b|oxford|button-down/.test(text)) neck = 'shirt';
  else if (/v-ausschnitt|v-neck/.test(text)) neck = 'v';

  let texture: TopSpec['texture'] = 'none';
  if (/zopf|cable/.test(text)) texture = 'cable';
  else if (/waffel|waffle/.test(text)) texture = 'waffle';

  let chest: TopSpec['chest'] = 'none';
  if (/print|grafik|graphic/.test(text)) chest = 'print';
  else if (/motiv|stickerei|logo|emblem|patch/.test(text)) chest = 'small';

  return {
    kind: 'top',
    sleeve: short ? 'short' : 'long',
    neck,
    knit: /strick|knit|wolle|merino|kaschmir|cashmere/.test(text),
    texture,
    chest,
  };
}
