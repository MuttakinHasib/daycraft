import {
  addDays,
  doneDatesOf,
  habitDayOn,
  habitDueOn,
  habitStreak,
  weekdayOf,
  weekdaySetSummary,
  type Habit,
  type ISODate,
} from '@daycraft/domain';
import { Pressable, Text, View } from 'react-native';

import { colorValue, Icon, inkClassOn, useHueInks } from '@/components/ui';
import { useCheckIns } from '@/data/habit-store';
import { cn } from '@/lib/cn';

import { HabitCheckButton } from './habit-check-button';
import { openHabit } from './open-habit';

// The Habits tab card (navigation-and-modules): hue icon, name, Repeat and streak, the 44pt check button for
// today when the habit is due, and the last 7 days as bars ending today. The name opens Habit detail. Only
// today's button checks in. The bars draw done days only: not a partial count, and not a check-in on a day off.

interface HabitCardProps {
  habit: Habit;
  today: ISODate;
}

export function HabitCard({ habit, today }: HabitCardProps) {
  const checkIns = useCheckIns(habit.id);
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
          accessibilityLabel={`${habit.name}, ${weekdaySetSummary(habit.weekdays)}, ${streakLine}`}
          accessibilityHint="Opens the habit"
          onPress={() => openHabit(habit.id, today)}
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
        {habitDueOn(habit, today) && <HabitCheckButton habit={habit} day={todaysDay} date={today} />}
      </View>
      <WeekBars habit={habit} today={today} />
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
