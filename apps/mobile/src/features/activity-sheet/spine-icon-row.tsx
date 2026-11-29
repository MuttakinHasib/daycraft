import { iconLabel, type ActivityColor, type IconName } from '@daycraft/domain';
import * as Haptics from 'expo-haptics';
import { Pressable, View } from 'react-native';

import { colorValue, Icon, inkClassOn, SectionLabel } from '@/components/ui';
import { cn } from '@/lib/cn';

// The slop brings the 32pt circle to a 44pt target, and the 38pt one past it.
const TOUCH_SLOP = 6;

interface IconRowProps {
  /** The icons offered inline before ⋯, in a fixed order, so a tap always lands on the same one. */
  choices: readonly IconName[];
  icon: IconName;
  hue: ActivityColor;
  onPick: (icon: IconName) => void;
  /** Opens the full icon picker drawer. */
  onOpenPicker: () => void;
  /** 38pt circles instead of 32pt, for a row of eight, which has the room. */
  large?: boolean;
}

interface IconCellProps {
  icon: IconName;
  hue: ActivityColor;
  selected: boolean;
  large: boolean;
  onPress: () => void;
}

function IconCell({ icon, hue, selected, large, onPress }: IconCellProps) {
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
      className={cn('items-center justify-center rounded-full', {
        'size-8': !large,
        'size-9.5': large,
        'bg-sunken': !selected,
      })}
    >
      <Icon name={icon} size={large ? 18 : 16} colorClassName={selected ? inkClassOn(hue) : 'text-ink-muted'} />
    </Pressable>
  );
}

/** An icon picked outside the caller's choices takes the last slot, so it stays visible. */
export function IconRow({ choices, icon, hue, onPick, onOpenPicker, large = false }: IconRowProps) {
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
            large={large}
            onPress={() => onPick(choice)}
          />
        ))}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="More icons"
          hitSlop={TOUCH_SLOP}
          onPress={onOpenPicker}
          className={cn('items-center justify-center rounded-full border border-dashed border-line-strong', {
            'size-8': !large,
            'size-9.5': large,
          })}
        >
          <Icon name="more" size={large ? 18 : 16} colorClassName="text-ink-subtle" />
        </Pressable>
      </View>
    </View>
  );
}
