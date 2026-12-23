import { describe, expect, it } from 'vitest';
import { SEED_ITEMS } from '../data/seed';
import { itemsFromCsv, parseCsv } from './csv';
import { UserError } from './errors';
import { withIds } from './items';

describe('parseCsv', () => {
  it('handles quotes, escaped quotes and line breaks in fields', () => {
    const csv = 'Teil,Notiz\r\n"Jacke, warm","Sagt ""wow""\nzweite Zeile"\r\n';
    expect(parseCsv(csv)).toEqual([
      ['Teil', 'Notiz'],
      ['Jacke, warm', 'Sagt "wow"\nzweite Zeile'],
    ]);
  });

  it('detects semicolons and skips empty rows', () => {
    expect(parseCsv('\uFEFFTeil;Farbe\n\nHemd;Blau\n;\n')).toEqual([
      ['Teil', 'Farbe'],
      ['Hemd', 'Blau'],
    ]);
  });
});

describe('itemsFromCsv', () => {
  const header = 'Teil,Status,Kategorie,Farbe,Größe,Marke,Sitz,Notiz';

  it('maps the sheet columns', () => {
    const items = itemsFromCsv(`${header}\n501 Jeans,Habe ich,Hose,Schwarz,'32,Levi's,,\n`);
    expect(items).toEqual([
      {
        name: '501 Jeans',
        status: 'Habe ich',
        category: 'Hose',
        color: 'Schwarz',
        size: '32',
        brand: "Levi's",
        fit: null,
        note: null,
      },
    ]);
  });

  it('gives a sheet export the same ids as the bundled snapshot', () => {
    const csv = [
      header,
      ...SEED_ITEMS.map((item) =>
        [
          item.name,
          item.status,
          item.category,
          item.color,
          item.size,
          item.brand,
          item.fit,
          item.note,
        ]
          .map((value) => `"${(value ?? '').replace(/"/g, '""')}"`)
          .join(','),
      ),
    ].join('\n');
    expect(withIds(itemsFromCsv(csv)).map((item) => item.id)).toEqual(
      SEED_ITEMS.map((item) => item.id),
    );
  });

  it('numbers duplicate rows', () => {
    const ids = withIds(itemsFromCsv(`Teil,Farbe\nPolo,Blau\nPolo,Blau\n`)).map((item) => item.id);
    expect(ids).toEqual(['polo-blau', 'polo-blau-2']);
  });

  it('explains a file without the item column', () => {
    expect(() => itemsFromCsv('Name des Hundes\nBello\n')).toThrow(UserError);
    expect(() => itemsFromCsv('Name des Hundes\nBello\n')).toThrow(/Spalte «Teil»/);
  });

  it('rejects an empty file', () => {
    expect(() => itemsFromCsv('')).toThrow(/leer/);
    expect(() => itemsFromCsv(`${header}\n`)).toThrow(/keine Teile/);
  });
});
