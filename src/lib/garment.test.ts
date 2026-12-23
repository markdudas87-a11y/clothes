import { describe, expect, it } from 'vitest';
import { SEED_ITEMS } from '../data/seed';
import { describeGarment } from './garment';

function specOf(name: string) {
  const item = SEED_ITEMS.find((candidate) => candidate.name === name);
  if (!item) throw new Error(`No seed item named ${name}`);
  return describeGarment(item);
}

describe('describeGarment', () => {
  it('draws the cardigan as an open knit with cables', () => {
    expect(specOf('Valencia Strickjacke')).toMatchObject({
      kind: 'top',
      neck: 'cardigan',
      sleeve: 'long',
      knit: true,
      texture: 'cable',
    });
  });

  it('reads collars and sleeve length from the notes', () => {
    expect(specOf('Strickpullover Rosin')).toMatchObject({ neck: 'polo', sleeve: 'long' });
    expect(specOf('On Air Strick-Polo')).toMatchObject({ neck: 'polo', sleeve: 'short' });
    expect(specOf('Aziza Hemd')).toMatchObject({ neck: 'shirt', sleeve: 'short' });
    expect(specOf('Aziza Waffel-T-Shirt')).toMatchObject({
      neck: 'crew',
      sleeve: 'short',
      texture: 'waffle',
      chest: 'small',
    });
    expect(specOf('Jazz v2 T-Shirt')).toMatchObject({ chest: 'print' });
  });

  it('knows outerwear', () => {
    expect(specOf('Garden of Eden Puffer-Weste')).toEqual({ kind: 'vest', chest: true });
    expect(specOf('Wollmantel JPRDUANE')).toEqual({ kind: 'coat', long: true });
  });

  it('knows trousers', () => {
    expect(specOf('Relaxed Wide Leg Pleated')).toEqual({
      kind: 'pants',
      wide: true,
      pleats: true,
      jeans: false,
      crease: false,
    });
    expect(specOf('501 Jeans')).toMatchObject({ jeans: true, wide: false });
    expect(specOf('Anzughose')).toMatchObject({ crease: true, jeans: false });
  });

  it('knows shoes', () => {
    expect(specOf('Theodor Sneaker')).toEqual({ kind: 'shoe', runner: false, whiteSole: true });
    expect(specOf('2002R')).toEqual({ kind: 'shoe', runner: true, whiteSole: false });
  });
});
