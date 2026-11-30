import { ActivityHue, isHexColor, type ActivityColor } from '@daycraft/domain';
import * as Haptics from 'expo-haptics';
import { Pressable, View } from 'react-native';

import { colorValue } from '@/components/ui';
import { cn } from '@/lib/cn';
import { scaledSlop } from '@/lib/scale';

// The slop brings the 32pt swatch to a 44pt target.
export const SWATCH_SLOP = scaledSlop(32, 6);
// On the color drawer, a form sheet drawn at about 96% on iOS 26, 46 lands as 44. Its grid has the room.
const DRAWER_SWATCH_SLOP = scaledSlop(32, 7);

const HUE_NAMES: Record<ActivityHue, string> = {
  [ActivityHue.CLAY]: 'Clay',
  [ActivityHue.AMBER]: 'Amber',
  [ActivityHue.SUN]: 'Sun',
  [ActivityHue.SAGE]: 'Sage',
  [ActivityHue.PINE]: 'Pine',
  [ActivityHue.SKY]: 'Sky',
  [ActivityHue.IRIS]: 'Iris',
  [ActivityHue.ROSE]: 'Rose',
  [ActivityHue.SLATE]: 'Slate',
};

/** A color's name for screen readers. */
export function colourName(color: ActivityColor): string {
  return isHexColor(color) ? `Custom color ${color}` : HUE_NAMES[color];
}

interface ColourSwatchProps {
  color: ActivityColor;
  selected: boolean;
  onPress: () => void;
  /** On the color picker's `elevated` background, so the ring's band matches what is behind it. */
  elevated?: boolean;
}

/** The selection ring sits inside the swatch, so picking never changes its size. */
export function ColourSwatch({ color, selected, onPress, elevated = false }: ColourSwatchProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={colourName(color)}
      accessibilityState={{ selected }}
      hitSlop={elevated ? DRAWER_SWATCH_SLOP : SWATCH_SLOP}
      onPress={() => {
        if (!selected) void Haptics.selectionAsync();
        onPress();
      }}
      style={{ backgroundColor: colorValue(color) }}
      className="size-8 rounded-full"
    >
      {selected && (
        <View
          className={cn('absolute inset-0.5 rounded-full border-2', {
            'border-surface': !elevated,
            'border-elevated': elevated,
          })}
        />
      )}
    </Pressable>
  );
}
