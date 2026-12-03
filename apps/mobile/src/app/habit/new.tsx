import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { habitRepository } from '@/data/habits/habit-store';
import { HabitSheet } from '@/features/habits/habit-sheet';

/** The habit sheet: New habit from the tab's +, the empty state and Plan's + Habit circle; Edit habit with `id`. */
export default function HabitRoute() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  // Read once: the sheet keeps its draft, and stays Edit habit while it closes after a delete.
  const [habit] = useState(() => (id ? (habitRepository.readHabit(id) ?? undefined) : undefined));
  return <HabitSheet habit={habit} />;
}
