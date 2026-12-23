import { UserError } from './errors';
import { OWNED_STATUS } from './slots';
import type { ItemData } from './schema';
import { normalize } from './text';

export const MAX_CSV_BYTES = 2 * 1024 * 1024;
const MAX_ROWS = 5000;

/** Parses CSV as spreadsheets export it: quoted fields, "" escapes, CRLF, BOM, and , ; or tab. */
export function parseCsv(input: string): string[][] {
  const text = input.replace(/^\uFEFF/, '');
  const delimiter = detectDelimiter(text);
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const char = text.charAt(i);
    if (inQuotes) {
      if (char !== '"') field += char;
      else if (text.charAt(i + 1) === '"') {
        field += '"';
        i++;
      } else inQuotes = false;
    } else if (char === '"') {
      inQuotes = true;
    } else if (char === delimiter) {
      row.push(field);
      field = '';
    } else if (char === '\n' || char === '\r') {
      if (char === '\r' && text.charAt(i + 1) === '\n') i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += char;
    }
  }
  if (field !== '' || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((cells) => cells.some((cell) => cell.trim() !== ''));
}

function detectDelimiter(text: string): string {
  const firstLine = text.split(/\r?\n/, 1)[0] ?? '';
  const counts = [',', ';', '\t'].map((d) => [d, firstLine.split(d).length - 1] as const);
  const [best] = [...counts].sort((a, b) => b[1] - a[1]);
  return best && best[1] > 0 ? best[0] : ',';
}

type Field = keyof ItemData;

/** Sheet column headers (normalized, letters only) and the item field each one fills. */
const HEADER_ALIASES: Record<Field, string[]> = {
  name: ['teil', 'name', 'artikel', 'kleidungsstueck'],
  status: ['status'],
  category: ['kategorie', 'category', 'typ'],
  color: ['farbe', 'farben', 'color', 'colour'],
  size: ['groesse', 'grosse', 'size'],
  brand: ['marke', 'brand'],
  fit: ['sitz', 'fit', 'passform'],
  note: ['notiz', 'notizen', 'note', 'notes', 'bemerkung'],
};

function fieldFor(header: string): Field | null {
  const key = normalize(header).replace(/[^a-z]/g, '');
  for (const [field, aliases] of Object.entries(HEADER_ALIASES) as Array<[Field, string[]]>) {
    if (aliases.includes(key)) return field;
  }
  return null;
}

/** A leading apostrophe marks "keep as text" in the sheet and is not part of the value. */
function clean(value: string | undefined): string {
  return (value ?? '').trim().replace(/^'/, '').trim();
}

/** Reads a CSV download of the Kleiderschrank sheet into items. Throws UserError with a readable message. */
export function itemsFromCsv(input: string): ItemData[] {
  const [header, ...rows] = parseCsv(input);
  if (!header) throw new UserError('Die Datei ist leer.');

  const columns = header.map(fieldFor);
  if (!columns.includes('name')) {
    throw new UserError('In der Datei fehlt die Spalte «Teil». Ist es der Export deines Sheets?');
  }
  if (rows.length > MAX_ROWS) throw new UserError('Die Datei hat zu viele Zeilen.');

  const items: ItemData[] = [];
  for (const cells of rows) {
    const values: Partial<Record<Field, string>> = {};
    columns.forEach((field, index) => {
      if (field && values[field] === undefined) values[field] = clean(cells[index]);
    });
    const name = values.name ?? '';
    if (!name) continue;
    items.push({
      name,
      status: values.status || OWNED_STATUS,
      category: values.category ?? '',
      color: values.color ?? '',
      size: values.size || null,
      brand: values.brand || null,
      fit: values.fit || null,
      note: values.note || null,
    });
  }
  if (items.length === 0) throw new UserError('In der Datei sind keine Teile eingetragen.');
  return items;
}
