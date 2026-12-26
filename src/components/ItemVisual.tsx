import { useMemo } from 'react';
import { catalogPhoto } from '../data/catalogPhotos';
import { parsePalette } from '../lib/colors';
import { describeGarment } from '../lib/garment';
import type { Item } from '../lib/schema';
import { isWish } from '../lib/slots';
import { cn } from '../lib/text';
import { GarmentArt } from './GarmentArt';

interface Props {
  item: Item;
  photoUrl?: string;
  className?: string;
}

/**
 * Every item sits on the same glass tile as in Hearth. A photo taken on this device fills
 * the tile; otherwise the cut-out product photo floats in it, framed like all the others;
 * without either, a drawing in the item's colours.
 */
export function ItemVisual({ item, photoUrl, className }: Props) {
  const palette = useMemo(() => parsePalette(item.color), [item.color]);
  const spec = useMemo(() => describeGarment(item), [item]);
  const cutout = photoUrl ? undefined : catalogPhoto(item.id);

  return (
    <div className={cn('tile relative overflow-hidden', className)}>
      {photoUrl ? (
        <img
          src={photoUrl}
          alt=""
          draggable={false}
          className="absolute inset-0 h-full w-full object-cover"
        />
      ) : cutout ? (
        <img
          src={cutout}
          alt=""
          draggable={false}
          decoding="async"
          className="garment absolute inset-0 h-full w-full object-contain p-[7%]"
        />
      ) : (
        <GarmentArt
          spec={spec}
          palette={palette}
          className="garment absolute inset-0 h-full w-full p-[10%]"
        />
      )}
      {isWish(item) && (
        <span className="absolute top-2 left-2 rounded-full bg-accent px-2 py-0.5 text-[11px] leading-[14px] font-semibold text-white">
          Wunsch
        </span>
      )}
    </div>
  );
}
