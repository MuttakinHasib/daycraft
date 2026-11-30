import { todayISO, type ISODate } from '@daycraft/domain';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { MonthPicker } from '@/features/plan/month-picker';
import { selectDate, selectedDateOr } from '@/features/plan/plan-state';
import { showOnPlan } from '@/features/plan/show-on-plan';

/** The month picker sheet, opened from the date title on Plan and on the Goals tab. */
export default function MonthPickerRoute() {
  const [today] = useState(() => todayISO(new Date()));
  // Set by a title on another tab: that title shows today, and a date picked from it opens on Plan.
  const { showOnPlan: leadsToPlan } = useLocalSearchParams<{ showOnPlan?: string }>();
  const pick = (date: ISODate) => {
    router.back();
    if (leadsToPlan) showOnPlan(date);
    else selectDate(date);
  };
  return (
    <MonthPicker
      selected={leadsToPlan ? today : selectedDateOr(today)}
      today={today}
      onPick={pick}
      onClose={() => router.back()}
      onToday={() => pick(today)}
    />
  );
}
