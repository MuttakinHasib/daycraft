import { todayISO, type ISODate } from '@daycraft/domain';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { habitsDateOr, selectHabitsDate } from '@/features/habits/habits-date';
import { MonthPicker } from '@/features/plan/month-picker';
import { MonthPickerTarget } from '@/features/plan/month-picker-target';
import { selectDate, selectedDateOr } from '@/features/plan/plan-state';
import { showOnPlan } from '@/features/plan/show-on-plan';

interface PickerDate {
  /** The day the grid marks. */
  selected: (today: ISODate) => ISODate;
  select: (date: ISODate) => void;
}

const PLAN_DATE: PickerDate = { selected: selectedDateOr, select: selectDate };

const TARGET_DATES: Record<MonthPickerTarget, PickerDate> = {
  [MonthPickerTarget.SHOW_ON_PLAN]: { selected: (today) => today, select: showOnPlan },
  [MonthPickerTarget.HABITS]: { selected: habitsDateOr, select: selectHabitsDate },
};

/** The month picker sheet, opened from the date title on Plan, on the Habits tab and on the Goals tab. */
export default function MonthPickerRoute() {
  const [today] = useState(() => todayISO(new Date()));
  const { target } = useLocalSearchParams<{ target?: MonthPickerTarget }>();
  const { selected, select } = (target && TARGET_DATES[target]) || PLAN_DATE;
  const pick = (date: ISODate) => {
    router.back();
    select(date);
  };
  return (
    <MonthPicker
      selected={selected(today)}
      today={today}
      onPick={pick}
      onClose={() => router.back()}
      onToday={() => pick(today)}
    />
  );
}
