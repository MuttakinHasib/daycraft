import type { ColorScheme } from '@daycraft/domain';

import { SemanticColor } from './colors';

/**
 * Frosted glass for things that float over content (the phone tab bar and its + button). On iOS 26
 * the system's Liquid Glass replaces the pill; these values are the fallback and the web treatment.
 * The veil is mostly opaque, so bright timeline colors don't show through the bar.
 */
export const glass = {
  /** The semantic color laid over the blur, and how much of it. */
  veil: {
    light: { color: SemanticColor.SURFACE, opacity: 0.88 },
    dark: { color: SemanticColor.ELEVATED, opacity: 0.82 },
  },
  /** The tab bar's veil: lighter than the sheets' so the pill reads as glass over the content, not as a solid chip. */
  tabBarVeil: {
    light: { color: SemanticColor.SURFACE, opacity: 0.6 },
    dark: { color: SemanticColor.ELEVATED, opacity: 0.5 },
  },
  /** The veil's share on Android's menus and dialogs, which are small enough to let more of the blur through. */
  overlayVeilOpacity: { light: 0.72, dark: 0.64 },
  /** The veil's share where dimmed text sits on the glass, such as the month grid's neighbouring days. */
  denseVeilOpacity: 0.92,
  /** CSS: `backdrop-filter: blur(20px) saturate(160%)`. */
  blurPx: 20,
  saturate: 1.6,
  /** expo-blur's intensity (0–100) that matches the CSS blur on iOS. */
  nativeBlurIntensity: 80,
  /** 1px rim around the glass: a hairline in light, so the bar stays visible on white screens. */
  edge: { light: 'rgba(28, 28, 28, 0.07)', dark: 'rgba(255, 255, 255, 0.09)' },
  /** 1px highlight along the top inner edge. */
  highlight: {
    light: 'rgba(255, 255, 255, 0.9)',
    dark: 'rgba(255, 255, 255, 0.1)',
  },
  shadow: {
    light: '0 1px 2px rgba(0, 0, 0, 0.05), 0 8px 24px rgba(0, 0, 0, 0.1)',
    dark: '0 1px 2px rgba(0, 0, 0, 0.3), 0 8px 24px rgba(0, 0, 0, 0.5)',
  },
  /** The quiet pill behind the selected tab (its icon and label turn `ink`). */
  selection: {
    light: 'rgba(28, 28, 28, 0.07)',
    dark: 'rgba(255, 255, 255, 0.11)',
  },
  /** The + beside the pill where glass is drawn: a top inner highlight and an accent glow (the accent at this share). */
  plus: {
    highlight: 'rgba(255, 255, 255, 0.22)',
    glow: '0 6px 18px',
    glowOpacity: 0.38,
  },
  /** The primary CTA's glow: a coral shadow under the glass body, and the top highlight of its drawn rim. */
  primaryGlow: {
    shadow: '0 8px 22px',
    shadowOpacity: 0.42,
  },
  /** Height of the `canvas` fade behind the floating bar, from the screen's bottom edge; solid for its lower 30%. */
  fadeHeight: 128,
  fadeSolidStop: 0.3,
} as const satisfies {
  veil: Record<ColorScheme, { color: SemanticColor; opacity: number }>;
  tabBarVeil: Record<ColorScheme, { color: SemanticColor; opacity: number }>;
  overlayVeilOpacity: Record<ColorScheme, number>;
  denseVeilOpacity: number;
  blurPx: number;
  saturate: number;
  nativeBlurIntensity: number;
  edge: Record<ColorScheme, string>;
  highlight: Record<ColorScheme, string>;
  shadow: Record<ColorScheme, string>;
  selection: Record<ColorScheme, string>;
  plus: { highlight: string; glow: string; glowOpacity: number };
  primaryGlow: { shadow: string; shadowOpacity: number };
  fadeHeight: number;
  fadeSolidStop: number;
};
