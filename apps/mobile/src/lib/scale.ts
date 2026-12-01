import { uiScale } from '@daycraft/design-tokens';
import { createContext } from 'react';
import { Dimensions } from 'react-native';

/**
 * How much this phone scales the design (1 from 390 wide up). Size classes and type presets follow `--spacing` by
 * themselves; this is for sizes that live in JavaScript. The app is portrait only, so it is read once.
 */
export const UI_SCALE = uiScale(Dimensions.get('window').width);

/** The scale icons are drawn at: `UI_SCALE`, or 1 inside `DesignSize`. */
export const IconScaleContext = createContext(UI_SCALE);

/**
 * The largest text size multiplier for chrome whose width is fixed, such as tab labels and segments, which would
 * otherwise cut their labels off. It is about the largest standard text size; the accessibility sizes go past it.
 */
export const MAX_CHROME_FONT_SCALE = 1.35;

/** A design size in points, scaled for this phone. */
export function scaled(points: number): number {
  return points * UI_SCALE;
}

/** The hit slop that keeps a scaled control's touch area as large as `slop` makes it at the design size. */
export function scaledSlop(designSize: number, slop: number): number {
  return slop + Math.ceil((designSize - scaled(designSize)) / 2);
}
