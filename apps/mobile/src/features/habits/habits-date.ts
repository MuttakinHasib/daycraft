import { todayISO, type ISODate } from '@daycraft/domain';
import { useNavigation } from 'expo-router';
import { useEffect, useSyncExternalStore } from 'react';

import { TabRoute } from '@/components/ui';

// The date the Habits tab shows, apart from Plan's. It lives outside the screen because the month picker and a
// reminder's tap, which are not under it, set it too.

type Listener = () => void;

/** Null while the tab is on today, so it follows the day as it changes. */
let selectedDate: ISODate | null = null;
const listeners = new Set<Listener>();

function set(date: ISODate | null) {
  if (date === selectedDate) return;
  selectedDate = date;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: Listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** The date the Habits tab shows: `today` until another date is picked. */
export function useHabitsDate(today: ISODate): ISODate {
  return useSyncExternalStore(subscribe, () => selectedDate) ?? today;
}

/** Picking today follows today rather than pinning it, so the tab moves on after midnight. */
export function selectHabitsDate(date: ISODate) {
  set(date === todayISO(new Date()) ? null : date);
}

/** Puts the Habits tab back on today. */
export function resetHabitsDate() {
  set(null);
}

/**
 * Resets the date once another tab is chosen. For the Habits tab's layout, whose navigation is the tab navigator's.
 * A screen's blur would not do: Habit detail and every sheet over the tabs blur the list while Habits is still the
 * chosen tab. The tab navigator's state says which tab is chosen, however it was chosen.
 */
export function useResetHabitsDateOnLeave() {
  const navigation = useNavigation();
  useEffect(
    () =>
      navigation.addListener('state', () => {
        const state = navigation.getState();
        if (state && state.routes[state.index]?.name !== TabRoute.HABITS) resetHabitsDate();
      }),
    [navigation],
  );
}
