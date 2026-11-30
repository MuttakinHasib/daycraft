import type { MinutesOfDay } from '@daycraft/domain';
import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { habitRemindersAllowed, requestHabitReminderPermission } from './habit-reminder-notification';
import { rebuildHabitReminders } from './habit-reminder-sync';

/**
 * The habit sheet's side of the notification permission: `ask` runs when a reminder time is set, and
 * `notificationsOff` is true while the draft has a reminder that the device will not deliver.
 */
export function useReminderPermission(reminderTime: MinutesOfDay | null) {
  // Null while unknown, including while the system prompt is up, so the sheet says nothing early.
  const [allowed, setAllowed] = useState<boolean | null>(null);

  useEffect(() => {
    // A failed read leaves the answer as it was.
    const read = () =>
      void habitRemindersAllowed().then(setAllowed, (error: unknown) => {
        console.warn('Couldn’t read the notification permission', error);
      });
    read();
    // Coming back from Settings may have changed it.
    const subscription = AppState.addEventListener('change', (next) => {
      if (next === 'active') read();
    });
    return () => subscription.remove();
  }, []);

  const ask = () => {
    setAllowed(null);
    void requestHabitReminderPermission().then(
      (granted) => {
        setAllowed(granted);
        // A habit saved before the answer has no reminders pending yet.
        if (granted) rebuildHabitReminders();
      },
      // With no answer the reminder can't be promised, so the sheet says notifications are off.
      (error: unknown) => {
        console.warn('Couldn’t ask for the notification permission', error);
        setAllowed(false);
      },
    );
  };

  return { notificationsOff: reminderTime !== null && allowed === false, ask };
}
