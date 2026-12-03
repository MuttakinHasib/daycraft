import type { ActivityColor } from '@daycraft/domain';

import { useThemeColors } from '@/theme/app-theme';

import { legibleColor } from '@/theme/activity-color';

// WCAG contrast: lines and icons need 3, small text 4.5.
const LINE_CONTRAST = 3;
const TEXT_CONTRAST = 4.5;

interface HueInks {
  /** For lines, icons and fills that must stand out. */
  line: string;
  /** For small text. */
  text: string;
}

/**
 * The shades of a hue or custom color that read on a background in the current theme: on a card unless another
 * background is given.
 */
export function useHueInks(hue: ActivityColor, background?: string): HueInks {
  const colors = useThemeColors();
  const against = { surface: background ?? colors.card, ink: colors.ink };
  return {
    line: legibleColor(hue, { ...against, minimum: LINE_CONTRAST }),
    text: legibleColor(hue, { ...against, minimum: TEXT_CONTRAST }),
  };
}
