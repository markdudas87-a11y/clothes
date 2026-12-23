import { useMemo } from 'react';
import { parsePalette, tileBackground } from '../lib/colors';
import { describeGarment } from '../lib/garment';
import type { Item } from '../lib/schema';
import { cn } from '../lib/text';
import { GarmentArt } from './GarmentArt';

interface Props {
  item: Item;
  photoUrl?: string;
  className?: string;
}

/** The item's photo if there is one, otherwise a drawing in its colours, on a tinted card. */
export function ItemVisual({ item, photoUrl, className }: Props) {
  const palette = useMemo(() => parsePalette(item.color), [item.color]);
  const spec = useMemo(() => describeGarment(item), [item]);

  return (
    <div
      className={cn('relative overflow-hidden', className)}
      style={{ background: tileBackground(palette.colors[0]) }}
    >
      {photoUrl ? (
        <img
          src={photoUrl}
          alt=""
          draggable={false}
          className="absolute inset-0 h-full w-full object-cover"
        />
      ) : (
        <GarmentArt
          spec={spec}
          palette={palette}
          className="absolute inset-0 h-full w-full p-[7%]"
        />
      )}
    </div>
  );
}
