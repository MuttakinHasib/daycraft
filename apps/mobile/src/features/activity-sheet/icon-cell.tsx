import { iconLabel, type ActivityColor, type IconName } from '@daycraft/domain';
import * as Haptics from 'expo-haptics';
import { Pressable, View } from 'react-native';

import { colorValue, Icon, inkClassOn } from '@/components/ui';
import { cn } from '@/lib/cn';

const ICON_CELL_WIDTH = `${100 / 6}%` as const;
// 46 is 44 on screen in the icon drawer, a form sheet drawn at about 96% (iOS 26). Cells sit further apart than this.
const TOUCH_SLOP = 1;

interface IconCellProps {
  icon: IconName;
  color: ActivityColor;
  selected: boolean;
  onPress: () => void;
}

/** One icon in the six-column picker grid, tinted with `color` when selected. Shared by the Colour & icon sheet and the icon drawer. */
export function IconCell({ icon, color, selected, onPress }: IconCellProps) {
  return (
    <View style={{ width: ICON_CELL_WIDTH }} className="items-center">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={iconLabel(icon)}
        accessibilityState={{ selected }}
        hitSlop={TOUCH_SLOP}
        onPress={() => {
          if (!selected) void Haptics.selectionAsync();
          onPress();
        }}
        style={selected ? { backgroundColor: colorValue(color) } : undefined}
        className={cn('size-touch items-center justify-center rounded-full', { 'bg-ink/8': !selected })}
      >
        <Icon name={icon} size={20} colorClassName={selected ? inkClassOn(color) : 'text-ink-muted'} />
      </Pressable>
    </View>
  );
}
