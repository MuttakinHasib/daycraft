import { TOUCH_TARGET } from '@daycraft/design-tokens';
import {
  addDays,
  completionPercent,
  doneDatesOf,
  habitControlLabel,
  habitDayOn,
  habitDueOn,
  habitStreak,
  habitTapHint,
  isDayDone,
  ONCE_A_DAY,
  weekdayOf,
  weekdaySetSummary,
  windowStartOf,
  type Habit,
  type HabitDay,
  type ISODate,
} from '@daycraft/domain';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { colorValue, Icon, inkClassOn, TextButton, useHueInks } from '@/components/ui';
import { tapCheckIn, useCheckIns } from '@/data/habit-store';
import { RING_STROKE, RingArcs } from '@/features/plan/progress-ring';
import { cn } from '@/lib/cn';
import { useThemeColors } from '@/theme/app-theme';

import { useDeleteHabit } from './use-delete-habit';

// The Habits tab card (navigation-and-modules): hue icon, name, Repeat and streak, the 44pt check button for
// today when the habit is due, the last 7 days as bars ending today, and, when the name is tapped, the 5-week
// heatmap with its completion %. Only today's button checks in. The bars and the heatmap draw done days only: not
// a partial count, and not a check-in on a day off.

interface HabitCardProps {
  habit: Habit;
  today: ISODate;
}

export function HabitCard({ habit, today }: HabitCardProps) {
  const checkIns = useCheckIns(habit.id);
  const [open, setOpen] = useState(false);
  const streak = habitStreak(habit, { checkIns, today });
  const todaysDay = habitDayOn(habit, checkIns.find((checkIn) => checkIn.date === today));
  const streakLine = streak === 0 ? 'Start a streak' : `${streak} day streak`;
  return (
    <View className="gap-3 rounded-card bg-card p-4">
      <View className="flex-row items-center gap-3">
        <View
          style={{ backgroundColor: colorValue(habit.hue) }}
          className="size-10 items-center justify-center rounded-full"
        >
          <Icon name={habit.icon} size={18} colorClassName={inkClassOn(habit.hue)} />
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={open ? `Hide history: ${habit.name}` : `Show history: ${habit.name}`}
          accessibilityState={{ expanded: open }}
          onPress={() => setOpen((current) => !current)}
          className="flex-1 gap-0.5 active:opacity-70"
        >
          <Text numberOfLines={1} className="type-activity font-sans-semibold text-ink">
            {habit.name}
          </Text>
          {/* When the day list is long, the streak moves to its own line instead of squeezing the words. */}
          <View className="flex-row flex-wrap items-center gap-x-1.5">
            <View className="shrink flex-row items-center gap-1.5">
              <Text className="shrink type-body-sm text-ink-muted">{weekdaySetSummary(habit.weekdays)}</Text>
              <Text className="type-body-sm text-ink-muted">·</Text>
            </View>
            <View className="flex-row items-center gap-1.5">
              <Icon name="flame" size={14} colorClassName="text-amber" />
              <Text className="type-body-sm text-ink-muted">{streakLine}</Text>
            </View>
          </View>
        </Pressable>
        {habitDueOn(habit, today) && <HabitCheckButton habit={habit} day={todaysDay} today={today} />}
      </View>
      <WeekBars habit={habit} today={today} />
      {open && <HabitHistory habit={habit} today={today} />}
    </View>
  );
}

/** The last 7 days ending today as bars in the hue, with the weekday letter under each. */
function WeekBars({ habit, today }: { habit: Habit; today: ISODate }) {
  const done = new Set(doneDatesOf(useCheckIns(habit.id)));
  const { line } = useHueInks(habit.hue);
  return (
    <View className="flex-row gap-1">
      {Array.from({ length: 7 }, (_, index) => {
        const date = addDays(today, index - 6);
        const checkedDay = done.has(date) && habitDueOn(habit, date);
        const isToday = date === today;
        return (
          <View key={date} className="flex-1 items-center gap-1">
            <View
              style={checkedDay ? { backgroundColor: line } : undefined}
              className={cn('h-2 w-full rounded-full', { 'bg-sunken': !checkedDay })}
            />
            <Text
              className={cn('type-micro font-sans-semibold', {
                'text-ink': isToday,
                'text-ink-subtle': !isToday,
              })}
            >
              {WEEKDAY_LETTERS[weekdayOf(date)]}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

// One letter per weekday, Sunday first (the reference's W T F S S M T row).
const WEEKDAY_LETTERS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

/** The expanded history: "Last 5 weeks" with the completion %, the heatmap, and Edit and Delete habit. */
function HabitHistory({ habit, today }: { habit: Habit; today: ISODate }) {
  const deleteHabit = useDeleteHabit();
  const checkIns = useCheckIns(habit.id);
  const done = new Set(doneDatesOf(checkIns));
  const { line } = useHueInks(habit.hue);
  const percent = completionPercent(habit, { checkIns, today });
  const start = windowStartOf({ today });
  return (
    <View className="gap-3 border-t border-line pt-3">
      <View className="flex-row justify-between">
        <Text className="type-meta text-ink-muted">Last 5 weeks</Text>
        <Text className="type-meta font-sans-semibold text-ink">{percent}% completion</Text>
      </View>
      <View className="gap-1">
        {Array.from({ length: 5 }, (_, week) => (
          <View key={week} className="flex-row gap-1">
            {Array.from({ length: 7 }, (_, day) => {
              const date = addDays(start, week * 7 + day);
              const future = date > today;
              const checkedDay = done.has(date) && habitDueOn(habit, date);
              return (
                <View
                  key={date}
                  style={checkedDay ? { backgroundColor: line } : undefined}
                  className={cn('h-6 flex-1 rounded-check', { 'bg-sunken': !checkedDay && !future })}
                />
              );
            })}
          </View>
        ))}
      </View>
      <View className="flex-row gap-2">
        <TextButton label="Edit habit" onPress={() => router.push({ pathname: '/habit/new', params: { id: habit.id } })} />
        <TextButton label="Delete habit" onPress={() => deleteHabit(habit)} />
      </View>
    </View>
  );
}

interface HabitCheckButtonProps {
  habit: Habit;
  /** Today's day for the habit. */
  day: HabitDay;
  today: ISODate;
}

/**
 * Today's check button: outlined in the hue and filled once the day is done. A count habit's outline fills as
 * its count rises, and a tap once it is full does nothing. The Habits tab checks in today only.
 */
function HabitCheckButton({ habit, day, today }: HabitCheckButtonProps) {
  const { line } = useHueInks(habit.hue);
  const colors = useThemeColors();
  const done = isDayDone(day);
  const filling = !done && day.requiredCount > ONCE_A_DAY;
  const hint = habitTapHint(day);
  const tap = () => {
    tapCheckIn(habit, today);
  };
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: done }}
      accessibilityLabel={habitControlLabel(habit.name, day)}
      accessibilityHint={hint}
      onPress={tap}
      // The ring stays when done, so a fill close to the card's own color still has an edge. While a count
      // fills, the arcs are the ring.
      style={filling ? undefined : { borderColor: line, backgroundColor: done ? colorValue(habit.hue) : undefined }}
      className={cn('size-touch items-center justify-center rounded-full', {
        'border-2': !filling,
        'active:opacity-80': hint !== undefined,
      })}
    >
      {filling && (
        <RingArcs
          size={TOUCH_TARGET}
          radius={(TOUCH_TARGET - RING_STROKE) / 2}
          percent={(day.timesDone / day.requiredCount) * 100}
          trackColor={colors['line-strong']}
          arcColor={line}
        />
      )}
      {done ? (
        <Icon name="check" size={20} strokeWidth={2.6} colorClassName={inkClassOn(habit.hue)} />
      ) : (
        <Icon name="check" size={20} strokeWidth={2.6} color={line} />
      )}
    </Pressable>
  );
}
