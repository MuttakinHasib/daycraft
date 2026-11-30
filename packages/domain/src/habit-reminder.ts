import { addDays, fromISODate, todayISO, type ISODate, type MinutesOfDay } from './calendar';
import { habitDueOn, type Habit } from './habit';

/** The most local notifications iOS keeps pending for one app: it drops the rest. */
const IOS_PENDING_NOTIFICATION_LIMIT = 64;

/** What Focus keeps pending: its one session-end notification. */
const FOCUS_PENDING_NOTIFICATIONS = 1;

/** The most habit reminders kept pending at once: the rolling window, leaving room for Focus. */
export const HABIT_REMINDER_LIMIT = IOS_PENDING_NOTIFICATION_LIMIT - FOCUS_PENDING_NOTIFICATIONS;

/** What a reminder reads of a check-in: how far the date got against what that date required. */
export interface ReminderCheckIn {
  habitId: string;
  date: ISODate;
  timesDone: number;
  requiredCount: number;
}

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
  checkIns: readonly ReminderCheckIn[];
  now: Date;
  /** The most to return; HABIT_REMINDER_LIMIT unless a test wants fewer. */
  limit?: number;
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

const dayKey = ({ habitId, date }: Pick<ReminderCheckIn, 'habitId' | 'date'>) => `${habitId}:${date}`;

/**
 * The reminders that should be pending as of `now`: one per habit per due day at its reminder time, only those
 * still to come, none for a day already done, soonest first and capped. Habits sharing a time keep the order given.
 */
export function pendingHabitReminders(input: PendingHabitRemindersInput): HabitReminder[] {
  const { habits, checkIns, now, limit = HABIT_REMINDER_LIMIT } = input;
  const reminded = habits.filter(isReminded);
  if (reminded.length === 0) return [];
  const done = new Set(checkIns.filter((checkIn) => checkIn.timesDone >= checkIn.requiredCount).map(dayKey));
  const today = todayISO(now);
  const reminders: HabitReminder[] = [];
  // A habit is due at least once a week, so `limit` weeks always fill the window.
  for (let offset = 0; offset <= limit * 7 && reminders.length < limit; offset += 1) {
    const date = addDays(today, offset);
    const ofDay = reminded
      .filter((habit) => habitDueOn(habit, date) && !done.has(dayKey({ habitId: habit.id, date })))
      .map((habit) => ({ habitId: habit.id, date, title: habit.name, fireAt: localTime(date, habit.reminderTime) }))
      .filter((reminder) => reminder.fireAt > now.getTime())
      .sort((a, b) => a.fireAt - b.fireAt);
    reminders.push(...ofDay);
  }
  return reminders.slice(0, limit);
}
