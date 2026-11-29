import { iconLabel, type ActivityColor, type IconName } from '@daycraft/domain';
import * as Haptics from 'expo-haptics';
import { Pressable, View } from 'react-native';

import { colorValue, Icon, inkClassOn, SectionLabel } from '@/components/ui';
import { cn } from '@/lib/cn';

// The slop brings the 32pt circle to a 44pt target.
const TOUCH_SLOP = 6;

interface IconRowProps {
  /** The icons offered inline before ⋯, in a fixed order, so a tap always lands on the same one. */
  choices: readonly IconName[];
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

/** An icon picked outside the caller's choices takes the last slot, so it stays visible. */
export function IconRow({ choices, icon, hue, onPick, onOpenPicker }: IconRowProps) {
  const shown = choices.includes(icon) ? choices : [...choices.slice(0, -1), icon];
  return (
    <View className="gap-2">
      <SectionLabel>Icon</SectionLabel>
      <View className="flex-row items-center justify-between">
        {shown.map((choice) => (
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
