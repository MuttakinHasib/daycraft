import {
  contrastRatio,
  hexFromHsv,
  hsvFromHex,
  hueColors,
  inkOn,
  parseHexColor,
  semanticColors,
} from '@daycraft/design-tokens';
import { isActivityHue, type ActivityColor } from '@daycraft/domain';

interface Legibility {
  /** The background the color is drawn on. */
  surface: string;
  /** The theme's ink, which reads on that background: the color is mixed toward it. */
  ink: string;
  /** The contrast to reach: 3 for lines and icons, 4.5 for small text. */
  minimum: number;
}

interface Mix {
  from: string;
  to: string;
  /** How much of `to` the result takes, 0 to 1. */
  share: number;
}

/** The color to paint: a named hue's token value, or the custom hex code as picked. */
export function colorValue(color: ActivityColor): string {
  return isActivityHue(color) ? hueColors[color] : color;
}

/** The ink for icons and text on the color: white, or dark on a light custom color in both themes. */
export function inkClassOn(color: ActivityColor): string {
  // `ink` turns light in dark mode, so dark mode takes `canvas` (near black) for the same dark ink.
  return inkOn(colorValue(color)) === 'ink' ? 'text-ink dark:text-canvas' : 'text-on-hue';
}

/** The text on the sheet's header band: ink over the light tint, and in dark over the solid color. */
export function bandTextOn(color: ActivityColor): string {
  return inkOn(colorValue(color)) === 'ink' ? 'text-ink dark:text-canvas' : 'text-ink dark:text-on-hue';
}

// Lines and icons in the color sit on light surfaces; below this they fade into them.
const STROKE_MINIMUM = 3;

/** The color for lines and icons drawn in it on a light surface: a pale custom color is darkened until it reads. */
export function strokeColor(color: ActivityColor): string {
  const value = colorValue(color);
  const surface = semanticColors.light.card;
  if (contrastRatio(value, surface) >= STROKE_MINIMUM) return value;
  const hsv = hsvFromHex(value);
  let shade = value;
  for (let v = hsv.v; v > 0 && contrastRatio(shade, surface) < STROKE_MINIMUM; v -= 0.05) {
    shade = hexFromHsv({ h: hsv.h, s: Math.max(hsv.s, 0.6), v });
  }
  return shade;
}

// How far each try moves from the color toward the ink.
const INK_STEP = 0.05;

function mixHex({ from, to, share }: Mix): string {
  const end = parseHexColor(to);
  const parts = parseHexColor(from).map((channel, index) =>
    Math.round(channel + ((end[index] ?? channel) - channel) * share)
      .toString(16)
      .padStart(2, '0'),
  );
  return `#${parts.join('')}`;
}

interface Tint {
  /** The background the tint lies on. */
  surface: string;
  /** How much of the color the tint takes, 0 to 1. */
  share: number;
}

/** The solid color a hue tint shows as on a background, for judging what reads on top of it. */
export function tintOn(color: ActivityColor, { surface, share }: Tint): string {
  return mixHex({ from: surface, to: colorValue(color), share });
}

/**
 * The color as it reads on a background in either theme: itself when it has the contrast, otherwise mixed toward
 * the theme's ink until it does. A pale color is darkened in light and left alone in dark; a deep one the reverse.
 */
export function legibleColor(color: ActivityColor, { surface, ink, minimum }: Legibility): string {
  const value = colorValue(color);
  for (let share = 0; share < 1; share += INK_STEP) {
    const shade = mixHex({ from: value, to: ink, share });
    if (contrastRatio(shade, surface) >= minimum) return shade;
  }
  return ink;
}
