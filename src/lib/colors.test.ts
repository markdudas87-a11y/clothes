import { describe, expect, it } from 'vitest';
import { FALLBACK_COLOR, luminance, mix, parsePalette } from './colors';

describe('parsePalette', () => {
  it('reads a single colour', () => {
    expect(parsePalette('Braun')).toEqual({ colors: ['#7a5136'], pattern: 'solid' });
  });

  it('prefers the longer name at the same position', () => {
    expect(parsePalette('Dunkelgrün').colors).toEqual(['#2f4737']);
    expect(parsePalette('Schwarz-Grau').colors).toEqual(['#38393c']);
  });

  it('detects stripes', () => {
    expect(parsePalette('Dunkelgrün / Grau gestreift')).toEqual({
      colors: ['#2f4737', '#8e8e93'],
      pattern: 'stripes',
    });
  });

  it('treats several colours without stripes as a print', () => {
    const palette = parsePalette('Dunkelbraun / Rosa / Creme');
    expect(palette.colors).toHaveLength(3);
    expect(palette.pattern).toBe('multi');
  });

  it('ignores extra words', () => {
    expect(parsePalette('Beige (Linen)').colors).toEqual(['#d2be99']);
  });

  it('falls back to grey for unknown names', () => {
    expect(parsePalette('Mitternacht')).toEqual({ colors: [FALLBACK_COLOR], pattern: 'solid' });
    expect(parsePalette('')).toEqual({ colors: [FALLBACK_COLOR], pattern: 'solid' });
  });
});

describe('colour math', () => {
  it('mixes between two colours', () => {
    expect(mix('#000000', '#ffffff', 0.5)).toBe('#808080');
    expect(mix('#123456', '#ffffff', 0)).toBe('#123456');
  });

  it('computes luminance', () => {
    expect(luminance('#000000')).toBe(0);
    expect(luminance('#ffffff')).toBeCloseTo(1);
  });
});
