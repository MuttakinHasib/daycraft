import type { ISODate } from '@daycraft/domain';
import { router } from 'expo-router';

/** Opens Habit detail over the Habits tab, to check in on `date`: the day selected where it was opened from. */
export function openHabit(id: string, date: ISODate) {
  router.push({ pathname: '/habits/[id]', params: { id, date } });
}
