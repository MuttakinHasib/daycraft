import { pendingHabitReminders, todayISO } from '@daycraft/domain';
import { AppState } from 'react-native';

import { habitRepository } from '@/data/habits/habit-store';

import { habitRemindersAllowed, replaceHabitReminders } from './habit-reminder-notification';

// Rebuilds run one at a time, and writes that arrive while one waits its turn share it.
let queued: Promise<void> = Promise.resolve();
let waiting = false;

async function rebuild(): Promise<void> {
  const allowed = await habitRemindersAllowed();
  const now = new Date();
  await replaceHabitReminders(
    allowed
      ? pendingHabitReminders({
          habits: habitRepository.listLiveHabits(),
          checkIns: habitRepository.readCheckInsFrom(todayISO(now)),
          now,
        })
      : [],
  );
}

/**
 * Brings the pending reminders up to date. Nothing is read until a later turn of the event loop, so a write that
 * notifies from inside a transaction, as onboarding's does, is read only once the transaction has ended.
 */
export function rebuildHabitReminders(): void {
  if (waiting) return;
  waiting = true;
  queued = queued.then(async () => {
    waiting = false;
    try {
      await rebuild();
    } catch (error) {
      // Notification trouble never disturbs the app; the next rebuild tries again.
      console.warn('Couldn’t rebuild the habit reminders', error);
    }
  });
}

/**
 * Keeps the pending reminders current: now, after every habit or check-in write, and each time the app comes to
 * the foreground, which also moves the rolling window on. Returns the function that stops it.
 */
export function startHabitReminderSync(): () => void {
  rebuildHabitReminders();
  const unsubscribe = habitRepository.subscribe(rebuildHabitReminders);
  const foreground = AppState.addEventListener('change', (next) => {
    if (next === 'active') rebuildHabitReminders();
  });
  return () => {
    unsubscribe();
    foreground.remove();
  };
}
