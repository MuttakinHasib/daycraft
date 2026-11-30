import { hueTints, withOpacity } from '@daycraft/design-tokens';
import type { Habit } from '@daycraft/domain';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { colorValue, Icon, inkClassOn, tintOn, useHueInks } from '@/components/ui';
import { scaled } from '@/lib/scale';
import { useThemeColors } from '@/theme/app-theme';

// The row above the timeline (navigation-and-modules): horizontally scrolling 44pt circles 56pt apart, each
// with an 11pt label below; the last one is "+ Habit". Dashed until checked, solid with a badge once checked.

interface HabitCircleProps {
  habit: Habit;
  checked: boolean;
  /** A deleted habit is shown on the dates it existed as it was, not a button. */
  readOnly?: boolean;
  onToggle?: () => void;
}

const COLUMN_WIDTH = scaled(56);

/** One habit's circle and label: dashed in its hue until checked, solid with a check badge once checked. */
function HabitCircle({ habit, checked, readOnly = false, onToggle }: HabitCircleProps) {
  const colors = useThemeColors();
  // The ring and the pending icon are shaded until they read on the tint over the row, in either theme.
  const { line } = useHueInks(habit.hue, tintOn(habit.hue, { surface: colors.surface, share: hueTints.habitCircle }));
  const circle = (
    <View
      style={
        checked
          ? { backgroundColor: colorValue(habit.hue), borderColor: line }
          : {
              borderColor: line,
              borderStyle: 'dashed',
              backgroundColor: withOpacity(colorValue(habit.hue), hueTints.habitCircle),
            }
      }
      className="size-touch items-center justify-center rounded-full border-2"
    >
      {checked ? (
        <Icon name={habit.icon} size={18} colorClassName={inkClassOn(habit.hue)} />
      ) : (
        <Icon name={habit.icon} size={18} color={line} />
      )}
      {checked && (
        <View className="absolute -bottom-0.5 -right-0.5 size-5 items-center justify-center rounded-full bg-ink">
          <Icon name="check" size={11} strokeWidth={3} colorClassName="text-canvas" />
        </View>
      )}
    </View>
  );
  if (readOnly) {
    return (
      <View
        accessible
        accessibilityLabel={`${habit.name}${checked ? ', checked in' : ''}, deleted`}
        style={{ width: COLUMN_WIDTH }}
        className="items-center gap-1.5 opacity-60"
      >
        {circle}
        <Text numberOfLines={1} className="type-micro font-sans-medium text-ink">
          {habit.name}
        </Text>
      </View>
    );
  }
  return (
    <View style={{ width: COLUMN_WIDTH }} className="items-center gap-1.5">
      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked }}
        accessibilityLabel={`${habit.name}${checked ? ', checked in' : ''}`}
        onPress={onToggle}
        className="active:opacity-80"
      >
        {circle}
      </Pressable>
      <Text numberOfLines={1} className="type-micro font-sans-medium text-ink">
        {habit.name}
      </Text>
    </View>
  );
}

interface AddHabitCircleProps {
  onPress: () => void;
}

/** The dashed trailing circle that opens the New habit sheet. */
function AddHabitCircle({ onPress }: AddHabitCircleProps) {
  return (
    <View style={{ width: COLUMN_WIDTH }} className="items-center gap-1.5">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="New habit"
        onPress={onPress}
        className="size-touch items-center justify-center rounded-full border-2 border-dashed border-line-strong active:opacity-80"
      >
        <Icon name="plus" size={18} colorClassName="text-ink-subtle" />
      </Pressable>
      <Text className="type-micro font-sans-medium text-ink">Habit</Text>
    </View>
  );
}

interface HabitRowProps {
  /** The habits to show, already picked for the date. */
  habits: readonly Habit[];
  /** The ids checked in on that date, from the repository. */
  checkedIds: readonly string[];
  onToggleHabit: (habit: Habit) => void;
  /** Omitted in onboarding, where presets are the only way to pick habits (no + there). */
  onAddHabit?: () => void;
}

/** Plan's habit row: always present, even with no habits, ending in the + circle when it can add. */
export function HabitRow({ habits, checkedIds, onToggleHabit, onAddHabit }: HabitRowProps) {
  const checked = new Set(checkedIds);
  return (
    <View className="border-b border-line">
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerClassName="gap-1 px-page pb-3 pt-3.5"
      >
        {habits.map((habit) => (
          <HabitCircle
            key={habit.id}
            habit={habit}
            checked={checked.has(habit.id)}
            readOnly={habit.deletedDate !== null}
            onToggle={() => onToggleHabit(habit)}
          />
        ))}
        {onAddHabit && <AddHabitCircle onPress={onAddHabit} />}
      </ScrollView>
    </View>
  );
}
