import { ACTIVITY_ICONS, suggestIcons, type ActivityColor, type IconName } from '@daycraft/domain';
import { Pressable, View } from 'react-native';

import { colorValue, Icon, inkClassOn, SectionLabel } from '@/components/ui';
import { cn } from '@/lib/cn';

// Seven icons fit the row beside the dashed ⋯ that opens the full picker.
const ICON_ROW_SLOTS = 7;
// The 36pt circles reach a 44pt touch target with this slop.
const TOUCH_SLOP = 4;

interface IconRowProps {
  icon: IconName;
  hue: ActivityColor;
  title: string;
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
      accessibilityLabel={icon}
      accessibilityState={{ selected }}
      hitSlop={TOUCH_SLOP}
      onPress={onPress}
      style={selected ? { backgroundColor: colorValue(hue) } : undefined}
      className={cn('size-9 items-center justify-center rounded-full', { 'bg-sunken': !selected })}
    >
      <Icon name={icon} size={18} colorClassName={selected ? inkClassOn(hue) : 'text-ink-muted'} />
    </Pressable>
  );
}

/** The current icon, then the title's suggestions, then the picker's order, up to the row's slots. */
function rowChoices(current: IconName, title: string): IconName[] {
  const choices = new Set<IconName>([current]);
  for (const candidate of [...suggestIcons(title), ...ACTIVITY_ICONS]) {
    if (choices.size === ICON_ROW_SLOTS) break;
    choices.add(candidate);
  }
  return [...choices];
}

/**
 * The ICON row on the spine: title-derived suggestions selectable inline, ending in the dashed ⋯
 * that opens the full icon picker drawer.
 */
export function IconRow({ icon, hue, title, onPick, onOpenPicker }: IconRowProps) {
  return (
    <View className="gap-2.5">
      <SectionLabel>Icon</SectionLabel>
      <View className="flex-row items-center justify-between">
        {rowChoices(icon, title).map((choice) => (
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
          className="size-9 items-center justify-center rounded-full border-2 border-dashed border-line-strong"
        >
          <Icon name="more" size={18} colorClassName="text-ink-subtle" />
        </Pressable>
      </View>
    </View>
  );
}
