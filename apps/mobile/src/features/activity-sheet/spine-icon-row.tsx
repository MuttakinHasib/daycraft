import { iconLabel, type ActivityColor, type IconName } from '@daycraft/domain';
import * as Haptics from 'expo-haptics';
import { Pressable, View } from 'react-native';

import { colorValue, Icon, inkClassOn, SectionLabel } from '@/components/ui';
import { cn } from '@/lib/cn';

// The task's fixed icon row: it never reorders, so a tap always lands on the same icon. Nine icons and
// the ⋯ make ten cells, as many as the COLOR row, so the two rows share their columns and gaps.
const TASK_ICON_ROW: readonly IconName[] = [
  'list-plus',
  'pen',
  'book',
  'briefcase',
  'laptop',
  'cart',
  'phone',
  'video',
  'home',
];
// The 32pt circles, the same size as the COLOR row's, reach a 44pt target with this slop.
const TOUCH_SLOP = 6;

interface IconRowProps {
  icon: IconName;
  hue: ActivityColor;
  onPick: (icon: IconName) => void;
  /** Opens the full icon picker drawer. */
  onOpenPicker: () => void;
}

interface IconCellProps {
  icon: IconName;
  hue: ActivityColor;
  selected: boolean;
  onPress: () => void;
}

function IconCell({ icon, hue, selected, onPress }: IconCellProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={iconLabel(icon)}
      accessibilityState={{ selected }}
      hitSlop={TOUCH_SLOP}
      onPress={() => {
        if (!selected) void Haptics.selectionAsync();
        onPress();
      }}
      style={selected ? { backgroundColor: colorValue(hue) } : undefined}
      className={cn('size-8 items-center justify-center rounded-full', { 'bg-sunken': !selected })}
    >
      <Icon name={icon} size={16} colorClassName={selected ? inkClassOn(hue) : 'text-ink-muted'} />
    </Pressable>
  );
}

/**
 * The ICON row on the spine: the task's fixed set, ending in the dashed ⋯ that opens the full icon
 * picker drawer. An icon picked in the drawer that is not in the set takes the last slot, so the
 * chosen icon always shows.
 */
export function IconRow({ icon, hue, onPick, onOpenPicker }: IconRowProps) {
  const choices = TASK_ICON_ROW.includes(icon)
    ? TASK_ICON_ROW
    : [...TASK_ICON_ROW.slice(0, -1), icon];
  return (
    <View className="gap-2">
      <SectionLabel>Icon</SectionLabel>
      <View className="flex-row items-center justify-between">
        {choices.map((choice) => (
          <IconCell
            key={choice}
            icon={choice}
            hue={hue}
            selected={choice === icon}
            onPress={() => onPick(choice)}
          />
        ))}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="More icons"
          hitSlop={TOUCH_SLOP}
          onPress={onOpenPicker}
          className="size-8 items-center justify-center rounded-full border border-dashed border-line-strong"
        >
          <Icon name="more" size={16} colorClassName="text-ink-subtle" />
        </Pressable>
      </View>
    </View>
  );
}
