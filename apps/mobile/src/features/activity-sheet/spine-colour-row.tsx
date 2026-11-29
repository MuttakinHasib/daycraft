import { ActivityHue, isHexColor, type ActivityColor, type ActivityHue as Hue } from '@daycraft/domain';
import { Pressable, View } from 'react-native';

import { Icon, SectionLabel } from '@/components/ui';

import { ColourSwatch, SWATCH_SLOP } from './colour-swatch';

const NAMED_HUES = Object.values(ActivityHue);
interface ColourRowProps {
  /** The draft's hue; a custom color takes the row's trailing swatch. */
  hue: ActivityColor;
  onSelect: (hue: Hue) => void;
  /** Opens the color drawer — from the dashed + swatch, or from the custom swatch once one is set. */
  onOpenCustom: () => void;
}

/**
 * The COLOR row on the spine: the nine named hues selectable inline, ending in the dashed + that
 * opens the color drawer. Once a custom color is set, the trailing swatch shows it (selected) and
 * still opens the drawer, where the recent custom colors stay available as presets.
 */
export function ColourRow({ hue, onSelect, onOpenCustom }: ColourRowProps) {
  return (
    <View className="gap-2">
      <SectionLabel>Color</SectionLabel>
      <View className="flex-row items-center justify-between">
        {NAMED_HUES.map((named) => (
          <ColourSwatch key={named} color={named} selected={named === hue} onPress={() => onSelect(named)} />
        ))}
        {isHexColor(hue) ? (
          <ColourSwatch color={hue} selected onPress={onOpenCustom} />
        ) : (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Custom color"
            hitSlop={SWATCH_SLOP}
            onPress={onOpenCustom}
            className="size-8 items-center justify-center rounded-full border border-dashed border-line-strong"
          >
            <Icon name="plus" size={16} colorClassName="text-ink-subtle" />
          </Pressable>
        )}
      </View>
    </View>
  );
}
