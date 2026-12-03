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
import { Text, View } from 'react-native';
import Animated, { useAnimatedScrollHandler, useDerivedValue, useSharedValue } from 'react-native-reanimated';

import { colorValue, Icon, inkClassOn, tintOn, useHueInks } from '@/components';
import { JellyPressable } from '@/components/buttons/jelly-pressable';
import { HorizontalScrollEdgeFade } from '@/components/display/scroll-edge-fade';
import { MAX_CHROME_FONT_SCALE, scaled } from '@/lib/scale';
import { TABULAR } from '@/lib/tabular';
import { tapCounterLook } from '@/features/habits/habit-tap-counter-look';
import { useThemeColors } from '@/theme/app-theme';

// The row above the timeline (navigation-and-modules): horizontally scrolling 44pt circles 56pt apart, each
// with an 11pt label below; a row with no habits for the date ends in the + Habit circle. Each edge fades while
// more of the row lies past it.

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
      <JellyPressable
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
      >
        {circle}
      </JellyPressable>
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

interface AddHabitCircleProps {
  onPress: () => void;
}

/** The dashed trailing circle that opens the New habit sheet. */
function AddHabitCircle({ onPress }: AddHabitCircleProps) {
  return (
    <View style={{ width: COLUMN_WIDTH }} className="items-center gap-1.5">
      <JellyPressable accessibilityRole="button" accessibilityLabel="New habit" onPress={onPress}>
        <View className="size-touch items-center justify-center rounded-full border-2 border-dashed border-line-strong">
          <Icon name="plus" size={18} colorClassName="text-ink-subtle" />
        </View>
      </JellyPressable>
      <Text
        numberOfLines={1}
        maxFontSizeMultiplier={MAX_CHROME_FONT_SCALE}
        className="type-micro font-sans-medium text-ink"
      >
        Habit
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
  /** Opens the New habit sheet; shown only while the row has no habits for the date. Omitted in onboarding. */
  onAddHabit?: () => void;
}

/** Plan's habit row: always present, even with no habits; an empty row ends in the + Habit circle. */
export function HabitRow({ habits, date, checkIns, onTapHabit, onAddHabit }: HabitRowProps) {
  const scrollX = useSharedValue(0);
  const contentWidth = useSharedValue(0);
  const viewWidth = useSharedValue(0);
  const maxScrollX = useDerivedValue(() => Math.max(contentWidth.get() - viewWidth.get(), 0));
  const scrollHandler = useAnimatedScrollHandler((event) => {
    scrollX.set(event.contentOffset.x);
  });
  return (
    <View className="border-b border-line">
      <Animated.ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        onScroll={scrollHandler}
        scrollEventThrottle={16}
        onLayout={(event) => viewWidth.set(event.nativeEvent.layout.width)}
        onContentSizeChange={(width) => contentWidth.set(width)}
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
        {onAddHabit && habits.length === 0 && <AddHabitCircle onPress={onAddHabit} />}
      </Animated.ScrollView>
      <HorizontalScrollEdgeFade side="start" scrollX={scrollX} maxScrollX={maxScrollX} />
      <HorizontalScrollEdgeFade side="end" scrollX={scrollX} maxScrollX={maxScrollX} />
    </View>
  );
}
