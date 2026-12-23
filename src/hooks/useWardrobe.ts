import { useCallback, useEffect, useRef, useState } from 'react';
import { z } from 'zod';
import { createBackupFile, downloadFile, readBackupFile, type Backup } from '../lib/backup';
import { itemsFromCsv, MAX_CSV_BYTES } from '../lib/csv';
import { UserError } from '../lib/errors';
import { withIds } from '../lib/items';
import {
  loadAllPhotos,
  preparePhoto,
  replaceAllPhotos,
  storePhoto,
  takePhoto,
} from '../lib/photos';
import { itemSchema, type Catalog, type SavedFit } from '../lib/schema';
import { loadCatalog, loadFits, saveCatalog, saveFits } from '../lib/storage';
import type { ImportSummary } from '../screens/DataSheet';

type PhotoUrls = Record<string, string>;

function toUrls(photos: ReadonlyMap<string, Blob>): PhotoUrls {
  return Object.fromEntries([...photos].map(([id, blob]) => [id, URL.createObjectURL(blob)]));
}

function localDate(): string {
  const now = new Date();
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** Everything the app keeps on the device: the clothes list, saved fits and photos. */
export function useWardrobe() {
  const [catalog, setCatalog] = useState<Catalog>(loadCatalog);
  const [fits, setFits] = useState<SavedFit[]>(loadFits);
  const [photoUrls, setPhotoUrls] = useState<PhotoUrls>({});
  // Mirrors photoUrls for callbacks that must revoke an old object URL.
  const photoUrlsRef = useRef<PhotoUrls>({});

  useEffect(() => {
    photoUrlsRef.current = photoUrls;
  }, [photoUrls]);

  useEffect(() => {
    let active = true;
    loadAllPhotos()
      .then((photos) => {
        if (active) setPhotoUrls(toUrls(photos));
      })
      .catch(() => {
        // IndexedDB is unavailable (e.g. private mode): items keep their drawings.
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    saveFits(fits);
  }, [fits]);

  const showPhoto = useCallback((itemId: string, photo: Blob | null) => {
    const old = photoUrlsRef.current[itemId];
    if (old) URL.revokeObjectURL(old);
    const url = photo ? URL.createObjectURL(photo) : null;
    setPhotoUrls((previous) => {
      const next = { ...previous };
      if (url) next[itemId] = url;
      else delete next[itemId];
      return next;
    });
  }, []);

  const setPhoto = useCallback(
    async (itemId: string, file: File) => {
      const photo = await preparePhoto(file);
      try {
        await storePhoto(itemId, photo);
      } catch {
        throw new UserError('Das Foto konnte in diesem Browser nicht gespeichert werden.');
      }
      showPhoto(itemId, photo);
    },
    [showPhoto],
  );

  /** Removes a photo and returns a function that restores it. */
  const removePhoto = useCallback(
    async (itemId: string) => {
      const photo = await takePhoto(itemId);
      showPhoto(itemId, null);
      return async () => {
        if (!photo) return;
        await storePhoto(itemId, photo);
        showPhoto(itemId, photo);
      };
    },
    [showPhoto],
  );

  const importCsv = useCallback(
    async (file: File): Promise<ImportSummary> => {
      if (file.size > MAX_CSV_BYTES) throw new UserError('Die Datei ist zu gross für eine Liste.');
      const parsed = z.array(itemSchema).safeParse(withIds(itemsFromCsv(await file.text())));
      if (!parsed.success) throw new UserError('Einige Zeilen sind zu lang oder ungültig.');

      const before = new Set(catalog.items.map((item) => item.id));
      const after = new Set(parsed.data.map((item) => item.id));
      const next: Catalog = {
        source: 'import',
        updatedAt: new Date().toISOString(),
        items: parsed.data,
      };
      saveCatalog(next);
      setCatalog(next);
      return {
        total: parsed.data.length,
        added: [...after].filter((id) => !before.has(id)).length,
        removed: [...before].filter((id) => !after.has(id)).length,
      };
    },
    [catalog.items],
  );

  const exportBackup = useCallback(async () => {
    const photos = await loadAllPhotos().catch(() => new Map<string, Blob>());
    const file = await createBackupFile(catalog, fits, photos);
    downloadFile(file, `kleiderschrank-backup-${localDate()}.json`);
  }, [catalog, fits]);

  const restoreBackup = useCallback(async (backup: Backup) => {
    try {
      await replaceAllPhotos(backup.photos);
    } catch {
      throw new UserError('Die Fotos konnten in diesem Browser nicht gespeichert werden.');
    }
    Object.values(photoUrlsRef.current).forEach((url) => URL.revokeObjectURL(url));
    saveCatalog(backup.catalog);
    setCatalog(backup.catalog);
    setFits(backup.fits);
    setPhotoUrls(toUrls(backup.photos));
  }, []);

  return {
    catalog,
    fits,
    setFits,
    photoUrls,
    setPhoto,
    removePhoto,
    importCsv,
    exportBackup,
    readBackup: readBackupFile,
    restoreBackup,
  };
}
