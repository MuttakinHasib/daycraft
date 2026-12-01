import {
  formatRelativeDate,
  habitDayAt,
  isDayDone,
  type CheckIn,
  type Habit,
  type ISODate,
} from '@daycraft/domain';
import { Text, View } from 'react-native';

import { SectionLabel } from '@/components/ui';

import { HabitTapCounter } from './habit-tap-counter';

interface HabitCheckInSectionProps {
  habit: Habit;
  /** The habit's check-ins; the one on `date` is read from them. */
  checkIns: readonly CheckIn[];
  /** A date the habit can be checked in on. */
  date: ISODate;
  today: ISODate;
}

/** Detail's check-in for one date, which its label names: the day's status and the tap counter that changes it. */
export function HabitCheckInSection({ habit, checkIns, date, today }: HabitCheckInSectionProps) {
  const day = habitDayAt(habit, { checkIns, date });
  const status = isDayDone(day) ? 'Done' : 'Not done yet';
  return (
    <View className="gap-3">
      <SectionLabel>{`Check-in · ${formatRelativeDate(date, today)}`}</SectionLabel>
      {/* At large text the counter moves under the words instead of squeezing them. */}
      <View className="flex-row flex-wrap items-center justify-between gap-3 rounded-card bg-card p-4">
        <Text className="type-activity font-sans-semibold text-ink">{status}</Text>
        <HabitTapCounter habit={habit} day={day} date={date} />
      </View>
    </View>
  );
}
