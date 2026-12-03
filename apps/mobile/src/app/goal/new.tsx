import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { goalRepository } from '@/data/goals/goal-store';
import { GoalSheet } from '@/features/goals/goal-sheet';

/** The goal sheet: New goal from the Goals tab's + and its empty state; Edit goal with `id`. */
export default function GoalRoute() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  // Read once: deleting from the sheet must not turn it into New goal while it closes.
  const [goal] = useState(() => (id ? (goalRepository.readGoal(id) ?? undefined) : undefined));
  return <GoalSheet goal={goal} />;
}
