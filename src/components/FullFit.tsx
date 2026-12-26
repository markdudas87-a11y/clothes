import { useEffect, useMemo, useState } from 'react';
import { catalogPhoto } from '../data/catalogPhotos';
import { parsePalette } from '../lib/colors';
import { describeGarment } from '../lib/garment';
import type { Item, Slot } from '../lib/schema';
import { cn } from '../lib/text';
import { GarmentArt } from './GarmentArt';

/** Card size in layout units; everything below is placed in these units. */
const W = 100;
const H = 150;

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

/**
 * The outfit head to toe, each piece under the next with a little space between them, so
 * you can picture it worn. Every piece keeps its real size in centimetres, so a shirt and a
 * pair of jeans have their true proportions. Shoes are shown as a pair.
 */
const CM = {
  top: 70, // shoulder to hem
  outer: 72, // jacket or cardigan; a long coat is taller, see below
  longCoat: 102,
  bottom: 104, // waistband to hem
  shoe: 30, // heel to toe
  feet: 6, // space between the two shoes
  gap: 7, // space between pieces
};

interface Placed {
  key: string;
  slot: Slot;
  box: Box;
  mirror?: boolean;
}

function layout(aspect: Partial<Record<Slot, number>>): Placed[] {
  const out: Placed[] = [];
  // Work in centimetres, centred on x = 0, from the top down; scale at the end.
  let y = 0;
  const row = (slot: Slot, w: number, h: number) => {
    out.push({ key: slot, slot, box: { x: -w / 2, y, w, h } });
    y += h + CM.gap;
  };
  if (aspect.outer) {
    const h = aspect.outer < 0.7 ? CM.longCoat : CM.outer;
    row('outer', h * aspect.outer, h);
  }
  if (aspect.top) row('top', CM.top * aspect.top, CM.top);
  if (aspect.bottom) row('bottom', CM.bottom * aspect.bottom, CM.bottom);
  if (aspect.shoes) {
    const h = CM.shoe / aspect.shoes;
    out.push({
      key: 'shoes-left',
      slot: 'shoes',
      box: { x: -CM.feet / 2 - CM.shoe, y, w: CM.shoe, h },
      mirror: true,
    });
    out.push({ key: 'shoes-right', slot: 'shoes', box: { x: CM.feet / 2, y, w: CM.shoe, h } });
  }
  if (out.length === 0) return out;

  // Fit the whole look into the card with a margin, and centre it.
  const left = Math.min(...out.map((p) => p.box.x));
  const right = Math.max(...out.map((p) => p.box.x + p.box.w));
  const top = Math.min(...out.map((p) => p.box.y));
  const bottom = Math.max(...out.map((p) => p.box.y + p.box.h));
  const scale = Math.min((W - 16) / (right - left), (H - 10) / (bottom - top), 0.75);
  const dx = (W - (right - left) * scale) / 2;
  const dy = (H - (bottom - top) * scale) / 2;
  for (const p of out) {
    p.box = {
      x: dx + (p.box.x - left) * scale,
      y: dy + (p.box.y - top) * scale,
      w: p.box.w * scale,
      h: p.box.h * scale,
    };
  }
  return out;
}

const ORDER: Slot[] = ['outer', 'top', 'bottom', 'shoes'];

interface Props {
  pieces: Pieces;
  /** Frame classes; the big card on the builder by default. */
  className?: string;
}

export function FullFit({ pieces, className = 'glass mx-6 mb-6 rounded-[32px]' }: Props) {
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
  const placed = layout(aspect);
  const empty = ORDER.every((slot) => !pieces[slot]);

  return (
    <div
      className={cn('relative overflow-hidden', className)}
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
      {placed.map(({ key, slot, box, mirror }) => {
        const item = pieces[slot];
        if (!item) return null;
        return <Piece key={`${item.id}-${key}`} item={item} box={box} mirror={mirror} />;
      })}
    </div>
  );
}

function Piece({ item, box, mirror }: { item: Item; box: Box; mirror?: boolean }) {
  const url = catalogPhoto(item.id);
  const palette = useMemo(() => parsePalette(item.color), [item.color]);
  const spec = useMemo(() => describeGarment(item), [item]);
  const style = {
    left: `${box.x}%`,
    top: `${(box.y / H) * 100}%`,
    width: `${box.w}%`,
    height: `${(box.h / H) * 100}%`,
  };
  const flip = mirror ? { transform: 'scaleX(-1)' } : undefined;
  return (
    <div className="fit-piece garment" style={style}>
      {url ? (
        <img
          src={url}
          alt=""
          draggable={false}
          className="h-full w-full object-contain"
          style={flip}
        />
      ) : (
        <GarmentArt spec={spec} palette={palette} className="h-full w-full" />
      )}
    </div>
  );
}
