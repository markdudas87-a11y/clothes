const REPLACEMENTS: Record<string, string> = {
  ä: 'ae',
  ö: 'oe',
  ü: 'ue',
  ß: 'ss',
  é: 'e',
  è: 'e',
  à: 'a',
};

/** Lower case, German umlauts spelled out, single spaces. Used for matching, never for display. */
export function normalize(value: string): string {
  return value
    .toLowerCase()
    .replace(/[äöüßéèà]/g, (char) => REPLACEMENTS[char] ?? char)
    .replace(/\s+/g, ' ')
    .trim();
}

export function slugify(value: string): string {
  return normalize(value)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

const collator = new Intl.Collator('de', { numeric: true });

export function compareText(a: string, b: string): number {
  return collator.compare(a, b);
}

export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(' ');
}
