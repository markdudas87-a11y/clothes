import { describe, expect, it } from 'vitest';
import { SEED_ITEMS } from '../data/seed';
import {
  buildOptions,
  choicesFor,
  EMPTY_OUTFIT,
  NO_LOCKS,
  resolveOutfit,
  sameOutfit,
  shuffleOutfit,
} from './outfit';
import { isWearable, isWish, slotOf, whyNotWearable } from './slots';

const options = buildOptions(SEED_ITEMS);

describe('slots', () => {
  it('puts the cardigan in the outer layer', () => {
    expect(slotOf({ name: 'Valencia Strickjacke', category: 'Strick' })).toBe('outer');
    expect(slotOf({ name: 'Roundneck Strickpullover', category: 'Strick' })).toBe('top');
    expect(slotOf({ name: '2002R', category: 'Schuhe' })).toBe('shoes');
  });

  it('leaves out items that do not fit or are not owned', () => {
    expect(whyNotWearable({ status: 'Habe ich', fit: 'Zu eng' })).toEqual({
      badge: 'Zu eng',
      reason: 'Sitz «Zu eng»',
    });
    expect(whyNotWearable({ status: 'Bestellt', fit: null })?.reason).toBe('Status «Bestellt»');
    expect(isWearable({ status: 'Habe ich', fit: 'Passt' })).toBe(true);
  });

  it('lets wish list items into outfits before they are bought', () => {
    expect(isWish({ status: 'Will ich kaufen' })).toBe(true);
    expect(isWearable({ status: 'Will ich kaufen', fit: null })).toBe(true);
    expect(isWearable({ status: 'Will ich kaufen', fit: 'Zu eng' })).toBe(false);
  });
});

describe('buildOptions', () => {
  it('groups the wearable seed items', () => {
    expect(options.outer).toHaveLength(4);
    expect(options.top).toHaveLength(11);
    expect(options.bottom).toHaveLength(5);
    expect(options.shoes).toHaveLength(2);
    expect(options.top.some((item) => item.name === 'Polo-Shirt')).toBe(false);
  });

  it('offers "no jacket" first in the outer row', () => {
    expect(choicesFor('outer', options)[0]).toBeNull();
    expect(choicesFor('top', options)).toBe(options.top);
  });
});

describe('resolveOutfit', () => {
  it('fills empty slots, but leaves the jacket off', () => {
    const outfit = resolveOutfit(EMPTY_OUTFIT, options);
    expect(outfit.outer).toBeNull();
    expect(outfit.top).toBe(options.top[0]?.id);
    expect(outfit.shoes).toBe(options.shoes[0]?.id);
  });

  it('replaces items that are gone or not wearable', () => {
    const outfit = resolveOutfit(
      { outer: 'deleted', top: 'polo-shirt-blau', bottom: null, shoes: null },
      options,
    );
    expect(outfit.outer).toBeNull();
    expect(outfit.top).toBe(options.top[0]?.id);
  });
});

describe('shuffleOutfit', () => {
  const start = resolveOutfit(EMPTY_OUTFIT, options);

  it('changes every unlocked slot', () => {
    const next = shuffleOutfit(start, options, NO_LOCKS, () => 0);
    expect(next.outer).not.toBe(start.outer);
    expect(next.top).not.toBe(start.top);
    expect(next.bottom).not.toBe(start.bottom);
    expect(next.shoes).not.toBe(start.shoes);
  });

  it('keeps locked slots', () => {
    const next = shuffleOutfit(start, options, { ...NO_LOCKS, bottom: true }, () => 0.5);
    expect(next.bottom).toBe(start.bottom);
  });

  it('compares outfits by their items', () => {
    expect(sameOutfit(start, { ...start })).toBe(true);
    expect(sameOutfit(start, { ...start, outer: 'x' })).toBe(false);
  });
});
