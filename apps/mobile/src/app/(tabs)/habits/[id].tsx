import { isISODate } from '@daycraft/domain';
import { useLocalSearchParams } from 'expo-router';

import { HabitDetailScreen } from '@/features/habits/habit-detail-screen';

export default function HabitDetailRoute() {
  const { id, date } = useLocalSearchParams<{ id: string; date?: string }>();
  return <HabitDetailScreen id={id} date={date && isISODate(date) ? date : undefined} />;
}
