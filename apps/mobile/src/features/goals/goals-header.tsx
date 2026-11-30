import { goalsSummary, type Goal, type ISODate } from '@daycraft/domain';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { DateHeader } from '@/features/plan/date-header';
import { MonthPickerTarget } from '@/features/plan/month-picker-target';
import { ProgressRing } from '@/features/plan/progress-ring';
import { showOnPlan } from '@/features/plan/show-on-plan';
import { WeekStrip } from '@/features/plan/week-strip';

interface GoalsHeaderProps {
  goals: Goal[];
  today: ISODate;
}

/**
 * The Goals tab's header: today's date title, the active goals in words and as a ring, and the week strip.
 * Picking a day, here or in the month picker, opens Plan on it.
 */
export function GoalsHeader({ goals, today }: GoalsHeaderProps) {
  // The week the strip has been paged to, which selects nothing; null shows today's.
  const [browsed, setBrowsed] = useState<ISODate | null>(null);
  // Leaving the tab puts the strip back on today's week. useFocusEffect needs the same callback every render.
  useFocusEffect(useCallback(() => () => setBrowsed(null), []));
  const { line, percent } = goalsSummary(goals, today);
  return (
    <DateHeader
      date={today}
      onPressTitle={() =>
        router.push({ pathname: '/month-picker', params: { target: MonthPickerTarget.SHOW_ON_PLAN } })
      }
      accessory={<ProgressRing percent={percent} accessibilityLabel={`${percent} percent complete`} />}
      subline={line}
    >
      <WeekStrip
        date={browsed ?? today}
        today={today}
        markedDate={today}
        onBrowse={setBrowsed}
        onSelectDate={showOnPlan}
      />
    </DateHeader>
  );
}
