import { router } from 'expo-router';

/** Opens Habit detail over the Habits tab. It checks in on the tab's selected date. */
export function openHabit(id: string) {
  router.push({ pathname: '/habits/[id]', params: { id } });
}
