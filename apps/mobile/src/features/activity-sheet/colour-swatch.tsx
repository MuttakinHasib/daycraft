import type { ActivityColor } from '@daycraft/domain';
import * as Haptics from 'expo-haptics';
import { Pressable, View } from 'react-native';

import { colorValue } from '@/components/ui';
import { cn } from '@/lib/cn';

import { colourName } from './colour-sheets';

// The 32pt swatches, the same size as the ICON row's circles, reach a 44pt target with this slop.
export const SWATCH_SLOP = 6;

interface ColourSwatchProps {
  color: ActivityColor;
  selected: boolean;
  onPress: () => void;
  /** On the color picker's `elevated` background, so the ring's band matches what is behind it. */
  elevated?: boolean;
}

/**
 * One 32pt color swatch, on the sheet's COLOR row and in the color picker's presets. The picked one
 * draws its ring inside itself, a band in the background's color that leaves a rim of the color around a dot of it,
 * so picking never changes its size. Picking a new one gives a selection haptic.
 */
export function ColourSwatch({ color, selected, onPress, elevated = false }: ColourSwatchProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={colourName(color)}
      accessibilityState={{ selected }}
      hitSlop={SWATCH_SLOP}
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
