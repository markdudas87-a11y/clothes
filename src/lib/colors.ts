import { normalize } from './text';

/** Colour names as they appear in the sheet (normalized: lower case, umlauts spelled out). */
const NAMED_COLORS: Record<string, string> = {
  'schwarz-grau': '#38393c',
  anthrazit: '#3a3b3f',
  schwarz: '#1b1b1d',
  black: '#1b1b1d',
  dunkelgrau: '#4b4c50',
  hellgrau: '#bdbdc1',
  grau: '#8e8e93',
  grey: '#8e8e93',
  gray: '#8e8e93',
  'off-white': '#eee9dd',
  'off white': '#eee9dd',
  offwhite: '#eee9dd',
  weiss: '#f4f4f1',
  white: '#f4f4f1',
  ecru: '#e7dcc3',
  ivory: '#f0e7d2',
  creme: '#eee1c6',
  cream: '#eee1c6',
  linen: '#d9c8a6',
  sand: '#d1ba90',
  beige: '#d2be99',
  khaki: '#a6996a',
  taupe: '#8c7e6c',
  camel: '#b88a55',
  cognac: '#9a5a2c',
  dunkelbraun: '#4a2f22',
  hellbraun: '#a6764f',
  braun: '#7a5136',
  brown: '#7a5136',
  dunkelgruen: '#2f4737',
  olivgruen: '#66693a',
  oliv: '#66693a',
  hellgruen: '#9dc49b',
  gruen: '#3f6b4a',
  green: '#3f6b4a',
  navy: '#1f2a44',
  dunkelblau: '#1f2a44',
  hellblau: '#9db8d9',
  blau: '#3a5d9a',
  blue: '#3a5d9a',
  tuerkis: '#3aa39c',
  rosa: '#e7a5b5',
  pink: '#e0779d',
  bordeaux: '#6a1f2c',
  weinrot: '#6a1f2c',
  rot: '#b3312f',
  red: '#b3312f',
  orange: '#dc7a2f',
  senf: '#c79a30',
  gelb: '#e3c24b',
  lila: '#7b5aa0',
  violett: '#7b5aa0',
};

const COLOR_KEYS = Object.keys(NAMED_COLORS);

export const FALLBACK_COLOR = '#8e8e93';

export type Pattern = 'solid' | 'stripes' | 'multi';

export interface Palette {
  colors: [string, ...string[]];
  pattern: Pattern;
}

/** Turns "Dunkelgrün / Grau gestreift" into two colours with a stripe pattern. */
export function parsePalette(colorText: string): Palette {
  const text = normalize(colorText);
  const parts = text.split(/\s*(?:\/|,|&|\+|\bund\b|\bmit\b)\s*/).filter(Boolean);
  const found = parts.map(matchColor).filter((hex): hex is string => hex !== null);
  const [first = FALLBACK_COLOR, ...rest] = [...new Set(found)];
  const colors: [string, ...string[]] = [first, ...rest];

  let pattern: Pattern = 'solid';
  if (colors.length > 1) pattern = /gestreift|streifen|stripe/.test(text) ? 'stripes' : 'multi';
  return { colors, pattern };
}

/** The colour name that starts earliest in the text wins; on a tie the longer name ("dunkelgruen" over "gruen"). */
function matchColor(part: string): string | null {
  let best: { position: number; length: number; hex: string } | null = null;
  for (const key of COLOR_KEYS) {
    const position = part.indexOf(key);
    if (position < 0) continue;
    if (
      !best ||
      position < best.position ||
      (position === best.position && key.length > best.length)
    ) {
      best = { position, length: key.length, hex: NAMED_COLORS[key] ?? FALLBACK_COLOR };
    }
  }
  return best?.hex ?? null;
}

type Rgb = [number, number, number];

function toRgb(hex: string): Rgb {
  const value = Number.parseInt(hex.slice(1), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

function toHex([r, g, b]: Rgb): string {
  const channel = (v: number) =>
    Math.round(Math.min(255, Math.max(0, v)))
      .toString(16)
      .padStart(2, '0');
  return `#${channel(r)}${channel(g)}${channel(b)}`;
}

/** Blends a towards b; amount 0 keeps a, 1 gives b. */
export function mix(a: string, b: string, amount: number): string {
  const [r1, g1, b1] = toRgb(a);
  const [r2, g2, b2] = toRgb(b);
  return toHex([r1 + (r2 - r1) * amount, g1 + (g2 - g1) * amount, b1 + (b2 - b1) * amount]);
}

/** Relative luminance (WCAG), 0 for black to 1 for white. */
export function luminance(hex: string): number {
  const linear = (v: number) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  const [r, g, b] = toRgb(hex);
  return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
}

export interface GarmentColors {
  fill: string;
  accent: string;
  accent2: string;
  /** Silhouette edge; light on dark garments so they stay visible on the black UI. */
  outline: string;
  /** Seams, ribbing, buttons. */
  detail: string;
  /** The inside of a garment, seen through an open neckline. */
  shade: string;
}

export function garmentColors({ colors }: Palette): GarmentColors {
  const [fill, second, third] = colors;
  const dark = luminance(fill) < 0.1;
  const detail = dark ? mix(fill, '#ffffff', 0.22) : mix(fill, '#000000', 0.2);
  return {
    fill,
    accent: second ?? detail,
    accent2: third ?? second ?? detail,
    outline: dark ? 'rgba(255,255,255,0.34)' : mix(fill, '#000000', 0.45),
    detail,
    shade: mix(fill, '#000000', 0.4),
  };
}

/** Card background tinted from the garment colour, fading to near black. */
export function tileBackground(hex: string): string {
  const veryDark = luminance(hex) < 0.03;
  const top = veryDark ? mix(hex, '#ffffff', 0.16) : mix(hex, '#000000', 0.55);
  const middle = veryDark ? mix(hex, '#ffffff', 0.06) : mix(hex, '#000000', 0.8);
  return `linear-gradient(145deg, ${top} 0%, ${middle} 60%, #0d0d0d 100%)`;
}
