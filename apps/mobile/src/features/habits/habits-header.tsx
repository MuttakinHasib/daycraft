import type { HabitListDay, ISODate } from '@daycraft/domain';
import { router } from 'expo-router';
import { View } from 'react-native';

import { TextButton } from '@/components/ui';
import { DateHeader } from '@/features/plan/date-header';
import { MonthPickerTarget } from '@/features/plan/month-picker-target';
import { ProgressRing } from '@/features/plan/progress-ring';
import { WeekStrip } from '@/features/plan/week-strip';

import { resetHabitsDate, selectHabitsDate } from './habits-date';

interface HabitsHeaderProps {
  date: ISODate;
  today: ISODate;
  day: HabitListDay;
}

/**
 * The Habits tab's header: the selected date's title, its habits in words and as a ring, a Today chip on any other
 * day, and the week strip without dots. Picking a day, here or in the month picker, stays on this tab.
 */
export function HabitsHeader({ date, today, day }: HabitsHeaderProps) {
  return (
    <DateHeader
      date={date}
      onPressTitle={() => router.push({ pathname: '/month-picker', params: { target: MonthPickerTarget.HABITS } })}
      accessory={
        <View className="flex-row items-center gap-2">
          {date !== today && <TextButton label="Today" onPress={resetHabitsDate} />}
          <ProgressRing percent={day.progress.percent} accessibilityLabel={day.ringLabel} />
        </View>
      }
      subline={day.subline}
    >
      {/* As on Plan, moving to another week selects the same weekday in it. */}
      <WeekStrip date={date} today={today} hideDots onBrowse={selectHabitsDate} onSelectDate={selectHabitsDate} />
    </DateHeader>
  );
}
