import { habitListDay, todayISO, type Habit, type HabitListDay, type ISODate } from '@daycraft/domain';
import { router } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';

import { Chip, ChipTone, SectionLabel } from '@/components';
import { useCheckInsOn, useHabits, useHabitsOn } from '@/data/habits/habit-store';
import { DashedAddRow } from '@/features/goals/dashed-add-row';
import { useNow } from '@/lib/use-now';
import { useTopInset } from '@/lib/use-top-inset';

import { ConsistencyCard } from './consistency-card';
import { HabitListRow } from './habit-list-row';
import { useHabitsDate } from './habits-date';
import { HabitsHeader } from './habits-header';

const openNewHabit = () => router.push('/habit/new');

/**
 * The Habits tab: the date header over a panel with the selected day's habits, or the empty state, then the
 * Consistency card.
 */
export function HabitsScreen() {
  const topInset = useTopInset();
  const today = todayISO(useNow());
  const date = useHabitsDate(today);
  const liveHabits = useHabits();
  // Those that existed on the date, so a habit deleted since is still part of it.
  const habits = useHabitsOn(date);
  const checkIns = useCheckInsOn(date);
  const day = habitListDay(habits, { date, today, checkIns });
  // A past date can still show habits that have all been deleted since.
  const empty = liveHabits.length === 0 && day.due.length === 0;
  return (
    <View style={{ paddingTop: topInset }} className="flex-1 bg-canvas">
      <HabitsHeader date={date} today={today} day={day} />
      <View className="mt-2 flex-1 overflow-hidden rounded-t-sheet border-t border-line bg-surface">
        {/* The bottom padding lets the last row scroll above the tab bar. */}
        <ScrollView contentContainerClassName="gap-6 px-page pt-6 pb-30">
          {empty ? <NoHabits /> : <HabitSections day={day} date={date} today={today} />}
          {/* History, not part of the selected day: it stays when every habit has since been deleted. */}
          <ConsistencyCard today={today} />
        </ScrollView>
      </View>
    </View>
  );
}

function NoHabits() {
  return (
    <View className="gap-4">
      <View className="gap-1">
        <Text className="type-activity font-sans-semibold text-ink">No habits yet.</Text>
        <Text className="type-body-sm text-ink-muted">
          A habit is something you repeat on the days you choose. Check it in to build a streak.
        </Text>
      </View>
      <Chip tone={ChipTone.ACCENT} icon="plus" onPress={openNewHabit} accessibilityLabel="New habit">
        New habit
      </Chip>
    </View>
  );
}

interface HabitSectionsProps {
  day: HabitListDay;
  date: ISODate;
  today: ISODate;
}

/** The habits due on the date, a New habit row, then the habits that aren't due under Not today. */
function HabitSections({ day, date, today }: HabitSectionsProps) {
  const rows = (habits: readonly Habit[], due: boolean) => (
    <View className="gap-1.5">
      {habits.map((habit) => (
        <HabitListRow key={habit.id} habit={habit} date={date} today={today} due={due} />
      ))}
    </View>
  );
  return (
    <>
      <View className="gap-2">
        <SectionLabel>{day.sectionLabel}</SectionLabel>
        {day.due.length === 0 ? (
          <Text className="type-body-sm text-ink-muted">{day.nothingDueLine}</Text>
        ) : (
          rows(day.due, true)
        )}
        <DashedAddRow label="New habit" onPress={openNewHabit} />
      </View>
      {day.notDue.length > 0 && (
        <View className="gap-2">
          <SectionLabel>Not today</SectionLabel>
          {rows(day.notDue, false)}
        </View>
      )}
    </>
  );
}
