import { todayISO, type ISODate } from '@daycraft/domain';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { PickerFrame } from '@/features/activity-sheet/picker-frame';
import { selectHabitsDate, useHabitsDate } from '@/features/habits/habits-date';
import { MonthPicker } from '@/features/plan/month-picker';
import { MonthPickerTarget } from '@/features/plan/month-picker-target';
import { selectDate, useSelectedDate } from '@/features/plan/plan-state';
import { showOnPlan } from '@/features/plan/show-on-plan';

interface PickerDate {
  /** The day the grid marks. */
  selected: ISODate;
  select: (date: ISODate) => void;
}

/** The month picker sheet, opened from the date title on Plan, on the Habits tab and on the Goals tab. */
export default function MonthPickerRoute() {
  const [today] = useState(() => todayISO(new Date()));
  const { target } = useLocalSearchParams<{ target?: MonthPickerTarget }>();
  // Both dates are subscribed to: the compiler would keep a getter's first answer.
  const planDate = useSelectedDate(today);
  const habitsDate = useHabitsDate(today);
  const targetDates: Record<MonthPickerTarget, PickerDate> = {
    [MonthPickerTarget.SHOW_ON_PLAN]: { selected: today, select: showOnPlan },
    [MonthPickerTarget.HABITS]: { selected: habitsDate, select: selectHabitsDate },
  };
  const { selected, select } = (target && targetDates[target]) || { selected: planDate, select: selectDate };
  const pick = (date: ISODate) => {
    router.back();
    select(date);
  };
  return (
    <PickerFrame surface>
      <MonthPicker
        selected={selected}
        today={today}
        onPick={pick}
        onClose={() => router.back()}
        onToday={() => pick(today)}
      />
    </PickerFrame>
  );
}
