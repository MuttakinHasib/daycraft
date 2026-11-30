import { iconLabel, iconRowIcons, type ActivityColor, type IconName } from '@daycraft/domain';
import * as Haptics from 'expo-haptics';
import { Pressable, View } from 'react-native';

import { colorValue, Icon, inkClassOn, SectionLabel } from '@/components/ui';
import { cn } from '@/lib/cn';
import { scaledSlop } from '@/lib/scale';

// The slop brings the 32pt circle to a 44pt target, and the 38pt one past it.
const TOUCH_SLOP = scaledSlop(32, 6);

export const IconRowSize = {
  /** 32pt circles. */
  REGULAR: 'regular',
  /** 38pt circles, for a row of eight, which has the room. */
  LARGE: 'large',
} as const;

// eslint-disable-next-line @typescript-eslint/no-redeclare -- const + same-named type is intentional
export type IconRowSize = (typeof IconRowSize)[keyof typeof IconRowSize];

interface IconSizing {
  /** The cell's size class. */
  circle: string;
  /** The icon's size in points. */
  glyph: number;
}

const ICON_SIZES: Record<IconRowSize, IconSizing> = {
  regular: { circle: 'size-8', glyph: 16 },
  large: { circle: 'size-9.5', glyph: 18 },
};

interface IconRowProps {
  /** The icons offered inline before ⋯, in a fixed order, so a tap always lands on the same one. */
  choices: readonly IconName[];
  icon: IconName;
  hue: ActivityColor;
  onPick: (icon: IconName) => void;
  /** Opens the full icon picker drawer. */
  onOpenPicker: () => void;
  size?: IconRowSize;
  /** An icon offered for what has been typed. It is shown in the row, and only a tap picks it. */
  suggestion?: IconName | null;
}

interface IconCellProps {
  icon: IconName;
  hue: ActivityColor;
  selected: boolean;
  size: IconRowSize;
  suggested: boolean;
  onPress: () => void;
}

function IconCell({ icon, hue, selected, size, suggested, onPress }: IconCellProps) {
  const { circle, glyph } = ICON_SIZES[size];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={suggested ? `${iconLabel(icon)}, suggested` : iconLabel(icon)}
      accessibilityState={{ selected }}
      hitSlop={TOUCH_SLOP}
      onPress={() => {
        if (!selected) void Haptics.selectionAsync();
        onPress();
      }}
      style={selected ? { backgroundColor: colorValue(hue) } : undefined}
      className={cn('items-center justify-center rounded-full', circle, { 'bg-sunken': !selected })}
    >
      <Icon
        name={icon}
        size={glyph}
        colorClassName={cn({ [inkClassOn(hue)]: selected, 'text-ink-muted': !selected })}
      />
    </Pressable>
  );
}

/** An icon picked or suggested outside the caller's choices takes a slot at the end, so it stays visible. */
export function IconRow(props: IconRowProps) {
  const { choices, icon, hue, onPick, onOpenPicker, size = IconRowSize.REGULAR, suggestion } = props;
  const { circle, glyph } = ICON_SIZES[size];
  const shown = iconRowIcons({ choices, icon, suggestion });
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
            size={size}
            suggested={choice === suggestion}
            onPress={() => onPick(choice)}
          />
        ))}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="More icons"
          hitSlop={TOUCH_SLOP}
          onPress={onOpenPicker}
          className={cn('items-center justify-center rounded-full border border-dashed border-line-strong', circle)}
        >
          <Icon name="more" size={glyph} colorClassName="text-ink-subtle" />
        </Pressable>
      </View>
    </View>
  );
}
