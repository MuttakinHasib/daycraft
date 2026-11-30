import { Stack } from 'expo-router';

import { useResetHabitsDateOnLeave } from '@/features/habits/habits-date';

// A link straight to one habit still has the tab under it, so Back and delete have somewhere to go.
export const unstable_settings = { anchor: 'index' };

export default function HabitsLayout() {
  useResetHabitsDateOnLeave();
  return <Stack screenOptions={{ headerShown: false }} />;
}
