import { addDays, fromISODate, todayISO, type ISODate, type MinutesOfDay } from './calendar';
import { doneIdsByDate, habitDueOn, type CheckIn, type Habit } from './habit';

/** The most local notifications iOS keeps pending for one app: it drops the rest. */
const IOS_PENDING_NOTIFICATION_LIMIT = 64;

/** What Focus keeps pending: its one session-end notification. */
const FOCUS_PENDING_NOTIFICATIONS = 1;

/** The most habit reminders kept pending at once: the rolling window, leaving room for Focus. */
export const HABIT_REMINDER_LIMIT = IOS_PENDING_NOTIFICATION_LIMIT - FOCUS_PENDING_NOTIFICATIONS;

/** One reminder that should be pending: one habit on one due date. */
export interface HabitReminder {
  habitId: string;
  date: ISODate;
  /** The habit's name, which titles the notification. */
  title: string;
  /** The reminder time on that date in local time, in epoch milliseconds. */
  fireAt: number;
}

export interface PendingHabitRemindersInput {
  /** The live habits in creation order. */
  habits: readonly Habit[];
  /** The check-ins from today on; a date without one is not done. */
  checkIns: readonly CheckIn[];
  now: Date;
}

type RemindedHabit = Habit & { reminderTime: MinutesOfDay };

function isReminded(habit: Habit): habit is RemindedHabit {
  return habit.reminderTime !== null && habit.deletedDate === null;
}

/** Built from the calendar date, so the wall-clock time holds across a daylight-saving change. */
function localTime(date: ISODate, minutes: MinutesOfDay): number {
  const time = fromISODate(date);
  time.setHours(Math.floor(minutes / 60), minutes % 60, 0, 0);
  return time.getTime();
}

/**
 * The reminders that should be pending as of `now`: one per habit per due day at its reminder time, only those
 * still to come, none for a day already done, soonest first and capped at HABIT_REMINDER_LIMIT. Habits sharing a time
 * keep the order given.
 */
export function pendingHabitReminders({ habits, checkIns, now }: PendingHabitRemindersInput): HabitReminder[] {
  const reminded = habits.filter(isReminded);
  if (reminded.length === 0) return [];
  const done = doneIdsByDate(checkIns);
  const today = todayISO(now);
  const reminders: HabitReminder[] = [];
  // A habit is due at least once a week, so as many weeks as the limit always fill the window.
  for (let offset = 0; offset <= HABIT_REMINDER_LIMIT * 7 && reminders.length < HABIT_REMINDER_LIMIT; offset += 1) {
    const date = addDays(today, offset);
    const ofDay = reminded
      .filter((habit) => habitDueOn(habit, date) && !done.get(date)?.has(habit.id))
      .map((habit) => ({ habitId: habit.id, date, title: habit.name, fireAt: localTime(date, habit.reminderTime) }))
      .filter((reminder) => reminder.fireAt > now.getTime())
      .sort((a, b) => a.fireAt - b.fireAt);
    reminders.push(...ofDay);
  }
  return reminders.slice(0, HABIT_REMINDER_LIMIT);
}
