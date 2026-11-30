import { useLocalSearchParams } from 'expo-router';

import { GoalDetailScreen } from '@/features/goals/goal-detail-screen';

export default function GoalDetailRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <GoalDetailScreen id={id} />;
}
