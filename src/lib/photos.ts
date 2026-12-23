import { clear, createStore, del, entries, get, set, setMany } from 'idb-keyval';
import { UserError } from './errors';

// Photos are blobs, too big for localStorage, so they live in IndexedDB keyed by item id.
const store = createStore('kleiderschrank', 'photos');

const MAX_UPLOAD_BYTES = 40 * 1024 * 1024;
const MAX_SIDE = 1280;
const JPEG_QUALITY = 0.85;

export async function loadAllPhotos(): Promise<Map<string, Blob>> {
  const all = await entries<string, unknown>(store);
  const photos = new Map<string, Blob>();
  for (const [id, value] of all) {
    if (typeof id === 'string' && value instanceof Blob) photos.set(id, value);
  }
  return photos;
}

export async function storePhoto(itemId: string, photo: Blob): Promise<void> {
  await set(itemId, photo, store);
}

/** Removes the photo and returns it, so the removal can be undone. */
export async function takePhoto(itemId: string): Promise<Blob | undefined> {
  const photo = await get<Blob>(itemId, store);
  await del(itemId, store);
  return photo;
}

export async function replaceAllPhotos(photos: ReadonlyMap<string, Blob>): Promise<void> {
  await clear(store);
  await setMany([...photos.entries()], store);
}

/** Checks the file and scales it down to a JPEG, so phone photos stay small on the device. */
export async function preparePhoto(file: File): Promise<Blob> {
  if (!file.type.startsWith('image/')) {
    throw new UserError('Das ist kein Bild. Wähle ein Foto aus.');
  }
  if (file.size > MAX_UPLOAD_BYTES) throw new UserError('Das Foto ist zu gross (max. 40 MB).');

  try {
    const image = await decode(file);
    const scale = Math.min(1, MAX_SIDE / Math.max(image.width, image.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(image.width * scale);
    canvas.height = Math.round(image.height * scale);
    const context = canvas.getContext('2d');
    if (!context) throw new Error('No 2D canvas context');
    context.drawImage(image.source, 0, 0, canvas.width, canvas.height);
    image.release();
    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error('Encoding failed'))),
        'image/jpeg',
        JPEG_QUALITY,
      );
    });
  } catch {
    throw new UserError('Das Foto konnte nicht gelesen werden. Versuch es mit einem JPG oder PNG.');
  }
}

interface DecodedImage {
  source: CanvasImageSource;
  width: number;
  height: number;
  release: () => void;
}

async function decode(file: File): Promise<DecodedImage> {
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
      return {
        source: bitmap,
        width: bitmap.width,
        height: bitmap.height,
        release: () => bitmap.close(),
      };
    } catch {
      // Some browsers cannot decode every format here; the <img> path below often can.
    }
  }
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.src = url;
  try {
    await img.decode();
  } catch (error) {
    URL.revokeObjectURL(url);
    throw error;
  }
  return {
    source: img,
    width: img.naturalWidth,
    height: img.naturalHeight,
    release: () => URL.revokeObjectURL(url),
  };
}
