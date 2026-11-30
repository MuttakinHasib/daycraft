import { dueHabits, todayISO } from '@daycraft/domain';
import { router } from 'expo-router';
import { View } from 'react-native';

import { Chip, ChipTone } from '@/components/ui';
import { useCheckedHabitIds, useHabits } from '@/data/habit-store';
import { TabScreen } from '@/features/navigation/tab-screen';
import { useNow } from '@/lib/use-now';

import { HabitCard } from './habit-card';

const EMPTY_DESCRIPTION = 'Habits for the days you choose, with streaks.';

/** The Habits tab: the summary line and one card per habit, or the empty state with a New habit chip. */
export function HabitsScreen() {
  const habits = useHabits();
  const clock = useNow();
  const today = todayISO(clock);
  const checkedIds = useCheckedHabitIds(today);

  if (habits.length === 0) {
    return (
      <TabScreen title="Habits" description={EMPTY_DESCRIPTION}>
        <Chip
          tone={ChipTone.ACCENT}
          icon="plus"
          onPress={() => router.push('/habit/new')}
          accessibilityLabel="New habit"
        >
          New habit
        </Chip>
      </TabScreen>
    );
  }

  const due = dueHabits(habits, today);
  const checked = due.filter((habit) => checkedIds.includes(habit.id)).length;
  const allDone = checked === due.length;
  const description =
    due.length === 0
      ? 'No habits due today.'
      : `${checked} of ${due.length} checked in today.${allDone ? ' A perfect day.' : ''}`;
  return (
    <TabScreen title="Habits" description={description}>
      <View className="gap-3">
        {habits.map((habit) => (
          <HabitCard key={habit.id} habit={habit} checked={checkedIds.includes(habit.id)} today={today} />
        ))}
      </View>
    </TabScreen>
  );
}
