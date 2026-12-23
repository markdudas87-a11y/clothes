import { z } from 'zod';
import { UserError } from './errors';
import { catalogSchema, savedFitSchema, type Catalog, type SavedFit } from './schema';

export const MAX_BACKUP_BYTES = 200 * 1024 * 1024;

const IMAGE_DATA_URL = /^data:(image\/(?:jpeg|png|webp|gif));base64,([A-Za-z0-9+/=]+)$/;

const backupSchema = z.object({
  app: z.literal('kleiderschrank'),
  version: z.literal(1),
  exportedAt: z.string().max(40),
  catalog: catalogSchema,
  fits: z.array(savedFitSchema).max(5000),
  photos: z.record(z.string().min(1).max(200), z.string().regex(IMAGE_DATA_URL)),
});

export interface Backup {
  exportedAt: string;
  catalog: Catalog;
  fits: SavedFit[];
  photos: Map<string, Blob>;
}

export async function createBackupFile(
  catalog: Catalog,
  fits: readonly SavedFit[],
  photos: ReadonlyMap<string, Blob>,
): Promise<Blob> {
  const encoded: Record<string, string> = {};
  for (const [id, blob] of photos) encoded[id] = await toDataUrl(blob);
  const data: z.infer<typeof backupSchema> = {
    app: 'kleiderschrank',
    version: 1,
    exportedAt: new Date().toISOString(),
    catalog,
    fits: [...fits],
    photos: encoded,
  };
  return new Blob([JSON.stringify(data)], { type: 'application/json' });
}

export async function readBackupFile(file: File): Promise<Backup> {
  if (file.size > MAX_BACKUP_BYTES) throw new UserError('Die Datei ist zu gross für ein Backup.');
  let json: unknown;
  try {
    json = JSON.parse(await file.text());
  } catch {
    throw new UserError('Die Datei ist kein Kleiderschrank-Backup.');
  }
  const result = backupSchema.safeParse(json);
  if (!result.success) throw new UserError('Die Datei ist kein gültiges Kleiderschrank-Backup.');

  const photos = new Map<string, Blob>();
  for (const [id, dataUrl] of Object.entries(result.data.photos)) {
    photos.set(id, fromDataUrl(dataUrl));
  }
  return {
    exportedAt: result.data.exportedAt,
    catalog: result.data.catalog,
    fits: result.data.fits,
    photos,
  };
}

function toDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error ?? new Error('Read failed'));
    reader.readAsDataURL(blob);
  });
}

/** Decodes by hand instead of fetch(dataUrl), which a strict content security policy blocks. */
export function fromDataUrl(dataUrl: string): Blob {
  const match = IMAGE_DATA_URL.exec(dataUrl);
  if (!match?.[1] || !match[2]) throw new UserError('Ein Foto im Backup ist beschädigt.');
  const binary = atob(match[2]);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new Blob([bytes], { type: match[1] });
}

export function downloadFile(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.append(link);
  link.click();
  link.remove();
  // Give the browser time to start the download before the URL goes away.
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
