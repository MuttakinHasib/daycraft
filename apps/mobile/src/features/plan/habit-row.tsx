import { hueTints, withOpacity } from '@daycraft/design-tokens';
import {
  habitControlLabel,
  habitDayAt,
  HabitTap,
  isDayDone,
  type CheckIn,
  type Habit,
  type HabitDay,
  type ISODate,
} from '@daycraft/domain';
import * as Haptics from 'expo-haptics';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { colorValue, Icon, inkClassOn, tintOn, useHueInks } from '@/components/ui';
import { MAX_CHROME_FONT_SCALE, scaled } from '@/lib/scale';
import { TABULAR } from '@/lib/tabular';
import { tapCounterLook } from '@/features/habits/habit-tap-counter-look';
import { useThemeColors } from '@/theme/app-theme';

// The row above the timeline (navigation-and-modules): horizontally scrolling 44pt circles 56pt apart, each
// with an 11pt label below. Habits are added from the Habits tab, not from this row.

// The circle keeps its size, so the count grows only a little with the text size; VoiceOver reads it in full.
const COUNT_MAX_FONT_SCALE = 1.2;

interface HabitCircleProps {
  habit: Habit;
  /** The habit's day on the row's date. */
  day: HabitDay;
  /** A deleted habit is shown on the dates it existed as it was, not a button. */
  readOnly?: boolean;
  /** A tap reports ADD; a long-press reports REMOVE. */
  onTap?: (change: HabitTap) => void;
}

const COLUMN_WIDTH = scaled(56);

/** One habit's circle and label: dashed in its hue until its day is done, then solid. */
function HabitCircle({ habit, day, readOnly = false, onTap }: HabitCircleProps) {
  const colors = useThemeColors();
  // The ring and the pending icon or count are shaded until they read on the tint over the row, in either theme.
  const inks = useHueInks(habit.hue, tintOn(habit.hue, { surface: colors.surface, share: hueTints.habitCircle }));
  const { line } = inks;
  const done = isDayDone(day);
  const circle = (
    <View
      style={
        done
          ? { backgroundColor: colorValue(habit.hue), borderColor: line }
          : {
              borderColor: line,
              borderStyle: 'dashed',
              backgroundColor: withOpacity(colorValue(habit.hue), hueTints.habitCircle),
            }
      }
      className="size-touch items-center justify-center rounded-full border-2"
    >
      <Icon
        name={habit.icon}
        size={18}
        color={done ? undefined : line}
        colorClassName={done ? inkClassOn(habit.hue) : undefined}
      />
      {done && (
        <View className="absolute -bottom-0.5 -right-0.5 h-5 min-w-5 items-center justify-center rounded-full bg-ink px-1">
          <Text
            numberOfLines={1}
            maxFontSizeMultiplier={COUNT_MAX_FONT_SCALE}
            style={TABULAR}
            className="type-micro font-sans-semibold text-canvas"
          >
            {`×${day.timesDone}`}
          </Text>
        </View>
      )}
    </View>
  );
  if (readOnly) {
    return (
      <View
        accessible
        accessibilityLabel={`${habitControlLabel(habit.name, day)}, deleted`}
        style={{ width: COLUMN_WIDTH }}
        className="items-center gap-1.5 opacity-60"
      >
        {circle}
        <Text
          numberOfLines={1}
          maxFontSizeMultiplier={MAX_CHROME_FONT_SCALE}
          className="type-micro font-sans-medium text-ink"
        >
          {habit.name}
        </Text>
      </View>
    );
  }
  return (
    <View style={{ width: COLUMN_WIDTH }} className="items-center gap-1.5">
      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked: done }}
        accessibilityLabel={habitControlLabel(habit.name, day)}
        accessibilityHint={tapCounterLook(habit.name, day).hint}
        onPress={() => {
          void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          onTap?.(HabitTap.ADD);
        }}
        onLongPress={() => {
          void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          onTap?.(HabitTap.REMOVE);
        }}
        className="active:opacity-80"
      >
        {circle}
      </Pressable>
      <Text
        numberOfLines={1}
        maxFontSizeMultiplier={MAX_CHROME_FONT_SCALE}
        className="type-micro font-sans-medium text-ink"
      >
        {habit.name}
      </Text>
    </View>
  );
}

interface HabitRowProps {
  /** The habits to show, already picked for the date. */
  habits: readonly Habit[];
  /** The row's date. */
  date: ISODate;
  /** The check-ins of that date, from the repository. */
  checkIns: readonly CheckIn[];
  onTapHabit: (habit: Habit, change: HabitTap) => void;
}

/** Plan's habit row: always present, even with no habits. Habits are added from the Habits tab. */
export function HabitRow({ habits, date, checkIns, onTapHabit }: HabitRowProps) {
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
            day={habitDayAt(habit, { checkIns, date })}
            readOnly={habit.deletedDate !== null}
            onTap={(change) => onTapHabit(habit, change)}
          />
        ))}
      </ScrollView>
    </View>
  );
}
