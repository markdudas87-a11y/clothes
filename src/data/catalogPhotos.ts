/**
 * Product photos that ship with the app, one per item id (src/assets/items/<id>.avif).
 * They are made with tools/cutout.swift, so every garment is cut out, the same size and
 * centred the same way. Add a photo: run the tool and name the file after the item id.
 */
const files = import.meta.glob<string>('../assets/items/*.avif', {
  eager: true,
  query: '?url',
  import: 'default',
});

const byId = new Map(
  Object.entries(files).map(([path, url]) => [path.slice(path.lastIndexOf('/') + 1, -5), url]),
);

export function catalogPhoto(itemId: string): string | undefined {
  return byId.get(itemId);
}
