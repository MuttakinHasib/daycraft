import { ActivityHue, type ActivityColor, type ActivityHue as Hue } from '@daycraft/domain';
import { Pressable, View } from 'react-native';

import { colorValue, Icon, SectionLabel } from '@/components/ui';

import { colourName } from './colour-sheets';

const NAMED_HUES = Object.values(ActivityHue);
// The 32pt swatches reach a 42pt touch target with this slop.
const TOUCH_SLOP = 5;

interface HueCellProps {
  hue: Hue;
  selected: boolean;
  onSelect: () => void;
}

function HueCell({ hue, selected, onSelect }: HueCellProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={colourName(hue)}
      accessibilityState={{ selected }}
      hitSlop={TOUCH_SLOP}
      onPress={onSelect}
      className="size-8 items-center justify-center rounded-full"
    >
      <View style={{ backgroundColor: colorValue(hue) }} className="size-8 rounded-full" />
      {selected && <View className="absolute -inset-1.5 rounded-full border-2 border-ink" />}
    </Pressable>
  );
}

interface ColourRowProps {
  /** The draft's hue; a custom colour shows no named swatch selected. */
  hue: ActivityColor;
  onSelect: (hue: Hue) => void;
}

/**
 * The COLOR row on the spine: the nine named hues selectable inline, ending in the dashed + that
 * stands for the custom colour drawer (inert until ticket 05).
 */
export function ColourRow({ hue, onSelect }: ColourRowProps) {
  return (
    <View className="gap-2.5">
      <SectionLabel>Color</SectionLabel>
      <View className="flex-row items-center justify-between">
        {NAMED_HUES.map((named) => (
          <HueCell key={named} hue={named} selected={named === hue} onSelect={() => onSelect(named)} />
        ))}
        <View className="size-8 items-center justify-center rounded-full border-2 border-dashed border-line-strong">
          <Icon name="plus" size={16} colorClassName="text-ink-subtle" />
        </View>
      </View>
    </View>
  );
}
