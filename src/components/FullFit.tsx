import { useEffect, useMemo, useState } from 'react';
import { catalogPhoto } from '../data/catalogPhotos';
import { parsePalette } from '../lib/colors';
import { describeGarment } from '../lib/garment';
import type { Item, Slot } from '../lib/schema';
import { GarmentArt } from './GarmentArt';

/** Card size in layout units; everything below is placed in these units. */
const W = 100;
const H = 125;

type Pieces = Partial<Record<Slot, Item>>;

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

// Width / height of each cut-out, so pieces can be stacked by their real shape.
const aspects = new Map<string, number>();

function useAspects(urls: string[]): Map<string, number> {
  const [, setVersion] = useState(0);
  const key = urls.join('|');
  useEffect(() => {
    let alive = true;
    for (const url of urls) {
      if (aspects.has(url)) continue;
      const image = new Image();
      image.onload = () => {
        aspects.set(url, image.naturalWidth / Math.max(1, image.naturalHeight));
        if (alive) setVersion((v) => v + 1);
      };
      image.src = url;
    }
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- key stands for urls
  }, [key]);
  return aspects;
}

/** Largest size of a piece with this aspect that fits in maxW x maxH. */
function fit(aspect: number, maxW: number, maxH: number): { w: number; h: number } {
  const w = Math.min(maxW, maxH * aspect);
  return { w, h: w / aspect };
}

/**
 * Head to toe like a fit pic: the jacket behind, the top over the waist of the trousers,
 * shoes at the bottom. Each slot has a fixed box, so every outfit is framed the same way.
 */
function layout(aspect: Partial<Record<Slot, number>>): Partial<Record<Slot, Box>> {
  const boxes: Partial<Record<Slot, Box>> = {};
  const centred = (size: { w: number; h: number }, y: number): Box => ({
    x: (W - size.w) / 2,
    y,
    ...size,
  });

  if (aspect.outer) boxes.outer = centred(fit(aspect.outer, 72, 58), 4);
  if (aspect.top) {
    boxes.top = aspect.outer
      ? centred(fit(aspect.top, 50, 38), 9)
      : centred(fit(aspect.top, 62, 44), 4);
  }
  if (aspect.shoes) {
    const size = fit(aspect.shoes, 40, 17);
    boxes.shoes = centred(size, H - 4 - size.h);
  }
  if (aspect.bottom) {
    const upper = boxes.top ?? boxes.outer;
    const start = upper ? (boxes.top ? upper.y + upper.h - 6 : upper.y + upper.h * 0.42) : 6;
    const end = boxes.shoes ? boxes.shoes.y + boxes.shoes.h * 0.3 : H - 4;
    boxes.bottom = centred(fit(aspect.bottom, 46, end - start), start);
  }

  // Centre the whole look vertically when it is shorter than the card.
  const placed = Object.values(boxes);
  if (placed.length > 0 && !boxes.shoes) {
    const top = Math.min(...placed.map((b) => b.y));
    const bottom = Math.max(...placed.map((b) => b.y + b.h));
    const shift = (H - bottom - top) / 2;
    for (const box of placed) box.y += shift;
  }
  return boxes;
}

// Back to front: the jacket hangs behind, the top sits over the waistband.
const ORDER: Slot[] = ['outer', 'bottom', 'top', 'shoes'];

interface Props {
  pieces: Pieces;
}

export function FullFit({ pieces }: Props) {
  const urls = useMemo(
    () =>
      ORDER.flatMap((slot) => {
        const item = pieces[slot];
        const url = item && catalogPhoto(item.id);
        return url ? [url] : [];
      }),
    [pieces],
  );
  const known = useAspects(urls);

  const aspect: Partial<Record<Slot, number>> = {};
  for (const slot of ORDER) {
    const item = pieces[slot];
    if (!item) continue;
    const url = catalogPhoto(item.id);
    // Drawings have a fixed shape; a photo waits until its shape is known.
    const value = url ? known.get(url) : slot === 'shoes' ? 172 / 88 : 1;
    if (value) aspect[slot] = value;
  }
  const boxes = layout(aspect);
  const empty = ORDER.every((slot) => !pieces[slot]);

  return (
    <div
      className="glass relative mx-6 mb-6 overflow-hidden rounded-[32px]"
      style={{ aspectRatio: `${W} / ${H}` }}
      role="img"
      aria-label={
        empty
          ? 'Noch nichts ausgewählt'
          : `Ganzer Fit: ${ORDER.flatMap((slot) => pieces[slot]?.name ?? []).join(', ')}`
      }
    >
      {empty && (
        <p className="absolute inset-0 grid place-items-center text-[15px] text-text-2">
          Wähl unten deine Teile aus
        </p>
      )}
      {ORDER.map((slot, index) => {
        const item = pieces[slot];
        const box = boxes[slot];
        if (!item || !box) return null;
        return <Piece key={item.id} item={item} box={box} z={index + 1} />;
      })}
    </div>
  );
}

function Piece({ item, box, z }: { item: Item; box: Box; z: number }) {
  const url = catalogPhoto(item.id);
  const palette = useMemo(() => parsePalette(item.color), [item.color]);
  const spec = useMemo(() => describeGarment(item), [item]);
  const style = {
    left: `${box.x}%`,
    top: `${(box.y / H) * 100}%`,
    width: `${box.w}%`,
    height: `${(box.h / H) * 100}%`,
    zIndex: z,
  };
  return url ? (
    <img src={url} alt="" draggable={false} className="fit-piece garment" style={style} />
  ) : (
    <div className="fit-piece garment" style={style}>
      <GarmentArt spec={spec} palette={palette} className="h-full w-full" />
    </div>
  );
}
